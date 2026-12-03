// Original joint-local castings for the three Federation artillery units.
// Dimensions are in game metres. Positive Z is forward for a standing suit.
import {casting} from './design-kit.js';

const PI = Math.PI, TAU = PI * 2;
const fore = [PI / 2, 0, 0], axle = [0, 0, PI / 2];
const sides = [-1, 1];
const C = {
  void: 0x182328, tyre: 0x29363b, steel: 0x52646b, zinc: 0x899797, white: 0xe2dfcc,
  chalk: 0xf1ecd7, plum: 0x632c34, ox: 0x9d3437, red: 0xd54b3d, hot: 0xf07046,
  yellow: 0xe4ac3c, lamp: 0xffcb54, blue: 0x3a6179, navy: 0x263f55, sea: 0x789491,
  lens: 0x418993, aqua: 0x89c8c8, ochre: 0xd3a34f, shade: 0x997037, light: 0xe2bb68
};

// Section curves taper to a small closed face at both ends. Width/depth are half extents.
function shell(a, color, rows, exponent = .58, steps = 24) {
  const cap = row => [row[0], .0001, .0001, row[3] || 0, row[4] || 0];
  a.hull(color, [cap(rows[0]), ...rows, cap(rows[rows.length - 1])], exponent, steps);
}
function face(a, color, points, depth = .025, lit = false) {
  a.plate(color, points, depth, .045, lit);
}
function panel(a, color, x, y, z, width, height, bevel = .05, depth = .025, lit = false) {
  const w = width / 2, h = height / 2, b = Math.min(bevel, w * .5, h * .6);
  face(a, color, [[-w+b,-h],[w-b,-h],[w,-h+b],[w,h-b],[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b]]
    .map(([dx,dy])=>[x+dx,y+dy,z]), depth, lit);
}
function flange(a, center, axis, profile, color, sides = 20, reversed = false) {
  // Surface of revolution with an explicitly recessed bore. Profile runs from the
  // solid breech to the outer muzzle lip and back down inside the barrel.
  a.skin(color, profile, sides, ([t,r],u) => {
    const p = r * Math.sin(TAU*u), q = r * Math.cos(TAU*u);
    if (axis === 'y') return [center[0]+p,center[1]+t,center[2]+q];
    if (axis === 'x') return [center[0]+t,center[1]-p,center[2]+q];
    return [center[0]+p,center[1]-q,center[2]+t];
  }, true, reversed);
}
function bore(a, center, axis, start, tip, radius, color = C.steel) {
  const length = tip-start, band=.12*length;
  flange(a,center,axis,[[start,.87*radius],[start+.05*length,radius],[tip-band,.79*radius],
    [tip-band*.88,1.06*radius],[tip-.018,1.06*radius],[tip,.92*radius],[tip,.62*radius],
    [tip-.02,.60*radius],[tip-band,.55*radius]],color);
  flange(a,center,axis,[[tip-band,.56*radius],[tip-band,.001]],C.void);
}
function packFins(a, x, y, z, n, w, rise) {
  for(let i=0;i<n;i++) a.box(C.steel,[x,y+i*rise,z],[w,.026,.052],[-.22,0,0]);
}
function hand(a, s) {
  shell(a,C.steel,[[-.105,.114,.095,.01],[.01,.133,.105,.005],[.11,.10,.083,-.018]],.53,16);
  for(let i=0;i<4;i++){
    const x=s*(-.080+i*.052),y=-.062+Math.abs(i-1)*.012;
    a.tube(C.tyre,[x,y+.04,.067],[x,y-.041,.09],.030,.028,8);
    a.tube(C.zinc,[x,y-.041,.09],[x,y-.061,.036],.028,.023,8);
  }
  a.tube(C.steel,[s*.102,.045,.022],[s*.141,-.019,.08],.035,.040);
  a.tube(C.tyre,[s*.141,-.019,.08],[s*.076,-.055,.108],.037,.032);
}
function gcHead(a) {
  a.cylinder(C.tyre,[0,.015,0],.1,.11,.1);
  shell(a,C.steel,[[.035,.14,.14],[.072,.190,.18],[.210,.203,.186],[.24,.17,.13]],.71);
  shell(a,C.white,[[.195,.204,.191],[.227,.218,.210,.002],[.281,.208,.196,-.009],
    [.342,.165,.161,-.014],[.371,.103,.112,-.025]],.78);
  // An ivory brow overhangs a single recessed amber ranging periscope.
  panel(a,C.void,0,.173,.187,.35,.105,.04,.026);
  face(a,C.yellow,[[-.146,.163,.203],[-.114,.145,.215],[.094,.145,.216],[.146,.171,.203],
    [.129,.197,.204],[-.132,.193,.204]],.011,true);
  face(a,C.lamp,[[-.116,.176,.215],[-.043,.177,.221],[-.029,.188,.219],[-.102,.186,.214]],.004,true);
  face(a,C.chalk,[[-.197,.210,.160],[-.137,.193,.214],[.125,.192,.215],[.203,.217,.163],
    [.145,.249,.190],[-.161,.246,.182]],.030);
  panel(a,C.white,0,.101,.170,.205,.066,.024,.033);
  for(const s of sides){
    a.cylinder(C.ox,[s*.183,.155,-.026],.091,.091,.066,axle,20);
    a.cylinder(C.steel,[s*.219,.156,-.026],.050,.054,.015,axle,16);
  }
  a.tube(C.zinc,[-.154,.254,-.080],[-.204,.498,-.117],.017,.006);
  a.box(C.ox,[.044,.358,-.057],[.079,.033,.139],[-.055,0,0]);
}
function gcTorso(a) {
  shell(a,C.plum,[[.0,.26,.206],[.09,.317,.23],[.26,.326,.235],[.39,.393,.256]],.59);
  for(let i=0;i<2;i++)shell(a,i?C.ox:C.steel,[[i*.105+.038,.301,.221],[i*.105+.085,.324,.244],
    [i*.105+.107,.303,.235]],.51,20);
  shell(a,C.ox,[[.218,.33,.212],[.323,.434,.280],[.58,.533,.322,-.014],
    [.782,.521,.282,-.030],[.898,.377,.203,-.018]],.58);
  for(const s of sides) {
    face(a,C.red,[[s*.045,.394,.345],[s*.221,.34,.331],[s*.46,.446,.265],[s*.528,.650,.162],
      [s*.478,.78,.245],[s*.18,.839,.303],[s*.042,.744,.359]],.082);
    face(a,C.hot,[[s*.095,.741,.357],[s*.198,.799,.314],[s*.446,.754,.270],[s*.422,.730,.287],[s*.192,.751,.334]],.011);
    face(a,C.void,[[s*.11,.375,.350],[s*.34,.395,.322],[s*.414,.456,.299],[s*.246,.463,.343]],.016);
    for(let i=0;i<3;i++)a.tube(C.zinc,[s*(.152+i*.059),.397+i*.006,.352-i*.010],
      [s*(.210+i*.059),.438+i*.006,.347-i*.009],.009,.009,6);
    shell(a,C.plum,[[.36,.155,.14,-.29,s*.265],[.42,.185,.165,-.32,s*.265],
      [.76,.176,.184,-.32,s*.265],[.83,.131,.128,-.30,s*.265]],.5);
    packFins(a,s*.264,.460,-.495,6,.21,.046);
  }
  shell(a,C.steel,[[.800,.29,.177],[.88,.226,.18],[.916,.191,.143]],.65);
  panel(a,C.white,.327,.589,.311,.094,.036,.008);
  panel(a,C.white,.247,.581,.326,.029,.034,.004);
  a.box(C.steel,[0,.49,-.346],[.183,.37,.154]);
  a.cylinder(C.void,[0,.44,-.432],.066,.066,.026,fore);
  a.cylinder(C.zinc,[0,.44,-.45],.039,.040,.014,fore);
}
function gcGuns(a) {
  a.cylinder(C.steel,[0,0,0],.11,.11,.76,axle);
  for(const s of sides){
    const x=s*.34, lower=s>0?.19:.09, upper=s>0?.39:.31;
    shell(a,C.tyre,[[-.18,.107,.118,0,x],[-.09,.149,.146,0,x],[.23,.145,.137,0,x],
      [upper+.06,.107,.11,-.01,x]],.54);
    shell(a,s>0?C.ox:C.red,[[lower-.16,.150,.131,-.01,x],[lower-.09,.166,.144,-.018,x],
      [upper,.14,.127,-.015,x],[upper+.04,.122,.114,-.014,x]],.48);
    a.cylinder(C.zinc,[x+s*.143,lower-.03,-.004],.057,.058,.031,axle,16);
    bore(a,[x,0,-.01],'y',upper,1,.086);
    a.cylinder(C.tyre,[x,.58,-.01],.097,.098,.068,undefined,16);
    a.tube(C.zinc,[x-s*.092,.00,-.11],[x-s*.091,.45,-.097],.021,.014);
  }
}
function gcHips(a) {
  shell(a,C.plum,[[-.19,.280,.176],[-.10,.374,.226],[.085,.412,.231],[.172,.33,.192]],.60);
  shell(a,C.steel,[[.072,.395,.229],[.122,.415,.238],[.154,.371,.215]],.54);
  for(const s of sides){
    face(a,C.ox,[[s*.078,.07,.237],[s*.346,.066,.197],[s*.421,-.125,.186],[s*.330,-.236,.238],
      [s*.135,-.202,.272]],.064);
    face(a,C.red,[[s*.104,.056,.257],[s*.333,.052,.214],[s*.361,-.039,.232],[s*.15,-.077,.281]],.018);
  }
  panel(a,C.tyre,0,.109,.249,.153,.103,.028);
  panel(a,C.yellow,0,.114,.266,.105,.048,.011,.007,true);
}
function gcUpper(a,s) {
  a.ball(C.tyre,[0,-.036,0],[.169,.179,.168]);
  shell(a,C.ox,[[-.545,.115,.135,-.012],[-.474,.139,.147],[ -.28,.169,.151],
    [-.132,.156,.151],[.006,.132,.13]],.57);
  shell(a,C.plum,[[-.202,.172,.194,0,s*.023],[-.129,.252,.258,.0,s*.044],
    [.018,.282,.251,-.012,s*.048],[.109,.237,.212,-.010,s*.047],[.154,.151,.136,-.004,s*.037]],.72);
  shell(a,C.red,[[-.14,.219,.241,0,s*.054],[-.10,.266,.265,0,s*.062],
    [.028,.277,.251,-.015,s*.062],[.125,.217,.19,-.022,s*.054],[.160,.146,.113,-.025,s*.046]],.68);
  a.cylinder(C.plum,[s*.299,-.003,-.030],.091,.095,.046,axle);
  a.cylinder(C.zinc,[s*.325,-.003,-.030],.044,.044,.014,axle,14);
  panel(a,C.white,s*.113,-.097,.251,.073,.034,.006,.010);
}
function gcFore(a,s) {
  a.cylinder(C.steel,[0,0,0],.104,.104,.267,axle);
  shell(a,C.plum,[[-.575,.106,.103],[-.506,.148,.147],[ -.248,.183,.181,.022,s*.014],[-.082,.121,.123]],.62);
  shell(a,C.red,[[-.481,.144,.14,.012],[-.424,.168,.177,.024,s*.02],[-.222,.192,.190,.033,s*.02],
    [-.128,.148,.145,.023,s*.008]],.58);
  face(a,C.hot,[[s*.011,-.437,.208],[s*.106,-.397,.199],[s*.146,-.207,.187],[s*.081,-.229,.232]],.018);
  a.cylinder(C.tyre,[0,-.563,0],.121,.098,.093);
}
function gcThigh(a,s) {
  a.ball(C.tyre,[0,-.025,0],[.184,.174,.159]);
  shell(a,C.ox,[[-.56,.16,.158],[-.462,.195,.193,-.013],[-.214,.22,.211,-.027],
    [-.085,.203,.173],[.006,.159,.151]],.63);
  face(a,C.red,[[s*.03,-.498,.172],[s*.144,-.439,.146],[s*.184,-.195,.114],
    [s*.103,-.125,.193],[-s*.076,-.163,.209],[-s*.113,-.362,.192]],.042);
  a.tube(C.zinc,[s*.143,-.163,-.142],[s*.135,-.494,-.142],.033,.028);
}
function gcShin(a,s) {
  a.cylinder(C.tyre,[0,0,0],.139,.139,.33,axle);
  shell(a,C.ox,[[-.924,.204,.183,-.021],[-.83,.232,.237,-.058],[-.609,.215,.237,-.075],
    [-.318,.225,.210,-.039],[-.110,.185,.155],[.026,.150,.124]],.67);
  face(a,C.red,[[-s*.20,-.187,.110],[-s*.143,-.344,.2],[s*.027,-.396,.236],
    [s*.174,-.229,.159],[s*.177,-.038,.142],[s*.056,.108,.135],[-s*.153,.026,.135]],.102);
  face(a,C.hot,[[-s*.143,-.377,.212],[-s*.117,-.79,.202],[s*.050,-.846,.204],
    [s*.119,-.505,.206],[s*.087,-.398,.224],[s*.003,-.453,.239]],.060);
  a.cylinder(C.steel,[0,-.916,-.018],.144,.135,.135);
  shell(a,C.tyre,[[-1.198,.214,.33,.057],[-1.16,.254,.363,.056],[-1.105,.247,.356,.054],
    [-1.035,.198,.268,.010]],.48);
  shell(a,C.steel,[[-1.115,.241,.342,.06],[-1.054,.231,.327,.048],[-.97,.177,.228,-.004],
    [-.948,.125,.151,-.015]],.48);
  panel(a,C.ox,s*.070,-1.076,.373,.161,.039,.011);
}

// A transverse casting from a closed outline in side elevation.
// Asymmetric end sections give the track covers chamfered ridges and inset panels.
function sideCasting(a,color,x,sections,outline) {
  const y=outline.reduce((sum,p)=>sum+p[0],0)/outline.length;
  const z=outline.reduce((sum,p)=>sum+p[1],0)/outline.length;
  a.skin(color,sections,outline.length,([dx,scale],u)=>{
    const p=outline[Math.round(u*outline.length)%outline.length];
    return [x+dx,y+(p[0]-y)*scale,z+(p[1]-z)*scale];
  },true,true);
}
function track(a,s) {
  const x=s*.707;
  // A two-sprocket racetrack, with a lower bogie train and links tangential to the belt.
  const flat=1.18,r=.226,c=-.836,perimeter=2*flat+TAU*r;
  function belt(t) {
    let d=(t%1)*perimeter;
    if(d<flat)return [c+r,-flat/2+d,1,0];
    d-=flat;
    if(d<PI*r){const k=d/r;return [c+r*Math.cos(k),flat/2+r*Math.sin(k),Math.cos(k),-Math.sin(k)];}
    d-=PI*r;
    if(d<flat)return [c-r,flat/2-d,-1,0];
    const k=(d-flat)/r;return [c-r*Math.cos(k),-flat/2-r*Math.sin(k),-Math.cos(k),Math.sin(k)];
  }
  for(let i=0;i<36;i++){
    const [y,z,dz,dy]=belt((i+.5)/36);
    const rot=[-Math.atan2(dy,dz),0,0];
    a.box(i%4?C.tyre:C.steel,[x,y,z],[.432,.066,perimeter/36*.95],rot);
    a.box(C.zinc,[x,y+dz*.032,z-dy*.032],[.345,.021,.026],rot);
  }
  for(const z of [-.59,-.323,0,.323,.59]){
    const outer=Math.abs(z)>.5,rad=outer?.203:.170, y=outer?c:c-.054;
    a.cylinder(C.tyre,[x,y,z],rad,rad,.395,axle,20);
    a.cylinder(C.steel,[x+s*.201,y,z],rad*.86,rad*.86,.026,axle,20);
    a.cylinder(outer?C.sea:C.navy,[x+s*.222,y,z],rad*.60,rad*.65,.020,axle,14);
    a.cylinder(C.zinc,[x+s*.239,y,z],rad*.23,rad*.24,.017,axle,8);
  }
  const outline=[[-.768,-.68],[-.750,.48],[-.718,.75],[-.672,.868],[-.557,.838],
    [-.384,.586],[-.368,-.482],[-.454,-.731],[-.614,-.815],[-.754,-.813]];
  sideCasting(a,C.navy,x,[[-.238,.001],[-.238,.93],[-.209,1],[.208,1],[.238,.93],[.238,.001]],outline);
  const cover=[[-.740,-.586],[-.742,.377],[-.703,.608],[-.601,.730],[-.526,.645],
    [-.458,.500],[-.448,-.481],[-.522,-.666],[-.644,-.715]];
  sideCasting(a,C.blue,x+s*.235,[[-.018,.001],[-.018,.94],[-.011,1],[.011,1],[.018,.94],[.018,.001]],cover);
  for(let i=0;i<3;i++){
    const y=-.655+i*.051;
    a.box(C.steel,[x+s*.262,y,-.419],[.014,.015,.219],[-.09,0,0]);
  }
  a.box(C.white,[x+s*.252,-.562,.376],[.029,.105,.157],[.41,0,0]);
  a.box(C.white,[x+s*.252,-.552,.244],[.029,.104,.046],[.41,0,0]);
  a.tube(C.zinc,[x+s*.196,-.472,-.667],[x+s*.193,-.527,-.805],.018,.018);
}
function tankHips(a) {
  for(const s of sides)track(a,s);
  shell(a,C.navy,[[-.865,.487,.565,-.036],[-.745,.598,.832,.01],[-.549,.662,.876,.022],
    [-.363,.64,.777,-.006],[-.233,.527,.603,-.048]],.48);
  shell(a,C.blue,[[-.431,.589,.760,.028],[-.319,.585,.739,.035],[-.185,.442,.508,-.023]],.46);
  face(a,C.sea,[[-.396,-.405,.723],[-.47,-.481,.842],[.47,-.481,.842],[.392,-.406,.723],
    [.288,-.271,.581],[-.288,-.271,.581]],.068);
  for(const s of sides){
    face(a,C.white,[[s*.359,-.403,.736],[s*.464,-.436,.738],[s*.503,-.378,.645],
      [s*.438,-.320,.626]],.032);
    a.cylinder(C.void,[s*.383,-.545,.864],.065,.063,.06,fore);
    a.cylinder(C.lamp,[s*.383,-.545,.899],.04,.04,.012,fore,18,true);
    shell(a,C.steel,[[-.49,.154,.137,-.646,s*.31],[-.420,.168,.172,-.654,s*.31],
      [-.285,.133,.152,-.652,s*.31]],.45,16);
    packFins(a,s*.302,-.428,-.815,3,.185,.039);
  }
  for(const s of sides){
    a.tube(C.steel,[s*.240,-.265,.565],[s*.261,-.413,.811],.020,.021,8);
    a.tube(C.zinc,[s*.454,-.570,.817],[s*.481,-.651,.819],.020,.021,9);
    a.tube(C.zinc,[s*.481,-.651,.819],[s*.410,-.661,.853],.021,.021,9);
    a.tube(C.zinc,[s*.410,-.661,.853],[s*.391,-.598,.868],.021,.021,9);
  }
  face(a,C.navy,[[-.197,-.276,.618],[-.185,-.412,.813],[-.157,-.452,.854],
    [.153,-.452,.854],[.183,-.412,.813],[.195,-.276,.618]],.024);
  for(let i=0;i<4;i++)a.tube(C.steel,[-.141,-.312-i*.032,.688+i*.046],
    [.141,-.312-i*.032,.688+i*.046],.011,.011,8);
  a.cylinder(C.tyre,[0,-.144,-.012],.439,.502,.157);
  a.cylinder(C.zinc,[0,-.053,-.012],.398,.443,.042);
  a.cylinder(C.navy,[0,.044,0],.345,.355,.163);
}
function tankTorso(a) {
  shell(a,C.navy,[[-.088,.298,.259],[.066,.362,.284],[.204,.412,.333],
    [.400,.492,.356,-.024],[.636,.502,.339,-.041],[.752,.431,.258,-.011]],.6);
  face(a,C.blue,[[-.410,.322,.263],[-.300,.198,.304],[.300,.198,.304],[.410,.322,.263],
    [.397,.653,.269],[.176,.731,.315],[-.176,.731,.315],[-.397,.653,.269]],.102);
  face(a,C.white,[[-.263,.501,.333],[-.172,.41,.357],[.172,.41,.357],[.263,.501,.333],
    [.190,.586,.341],[-.190,.586,.341]],.047);
  panel(a,C.void,0,.511,.371,.283,.073,.023);
  for(let i=-2;i<=2;i++)a.tube(C.zinc,[i*.040-.012,.492,.379],[i*.040+.005,.530,.377],.006,.006,7);
  panel(a,C.sea,0,.319,.344,.292,.085,.014,.022);
  a.box(C.steel,[0,.319,.349],[.126,.026,.033]);
  for(const s of sides){
    face(a,C.sea,[[s*.286,.542,.312],[s*.443,.514,.23],[s*.496,.628,.193],
      [s*.410,.697,.246],[s*.314,.672,.303]],.047);
    a.cylinder(C.steel,[s*.461,.736,-.09],.14,.141,.248,axle);
    // Gun cradles wrap forward of the trunnions. The breech recoil rail is exposed from both sides.
    const x=s*.6;
    shell(a,C.tyre,[[.625,.099,.275,-.229,x],[.666,.137,.311,-.232,x],
      [.854,.143,.333,-.221,x],[.893,.105,.258,-.218,x]],.45);
    shell(a,C.white,[[.701,.128,.309,-.162,x],[.787,.153,.354,-.163,x],
      [.899,.140,.313,-.189,x],[.946,.087,.223,-.196,x]],.46);
    a.cylinder(C.blue,[x+s*.145,.775,-.239],.105,.105,.027,axle);
    a.cylinder(C.zinc,[x+s*.164,.775,-.239],.049,.049,.018,axle,12);
    a.tube(C.steel,[x,.77,-.007],[x,.78,.60],.115,.094);
    a.tube(C.zinc,[x,.683,.016],[x,.697,.598],.031,.022);
    bore(a,[x,.78,0],'z',.557,1.65,.076);
    a.cylinder(C.navy,[x,.78,.794],.083,.084,.094,fore);
    a.box(C.yellow,[x,.939,-.419],[.094,.014,.076]);
    shell(a,C.steel,[[.266,.168,.132,-.343,s*.236],[.333,.167,.148,-.381,s*.236],
      [.617,.157,.154,-.390,s*.236],[.688,.118,.127,-.356,s*.236]],.40,18);
    packFins(a,s*.231,.345,-.528,5,.205,.051);
  }
  a.cylinder(C.white,[0,.778,0],.266,.338,.133,undefined,24);
  a.cylinder(C.navy,[0,.864,0],.213,.232,.080,undefined,24);
}
function tankHead(a) {
  shell(a,C.white,[[-.092,.206,.204],[.011,.267,.244,.010],[.088,.241,.231,.016]],.63);
  shell(a,C.void,[[.044,.243,.227,.011],[.123,.229,.222,.008],[.257,.161,.174,-.017],
    [.302,.077,.116,-.028]],.76,28);
  for(const s of sides){
    face(a,C.lens,[[s*.017,.096,.241],[s*.185,.094,.196],[s*.204,.147,.160],
      [s*.132,.246,.137],[s*.017,.255,.157]],.012);
    face(a,C.aqua,[[s*.052,.240,.167],[s*.127,.230,.149],[s*.160,.184,.175],
      [s*.074,.202,.191]],.009);
    a.tube(C.white,[s*.205,.093,.136],[s*.135,.248,.105],.016,.011);
  }
  a.tube(C.steel,[0,.075,.244],[0,.264,.160],.012,.012);
  shell(a,C.white,[[.231,.145,.164,-.015],[.266,.145,.156,-.021],[.309,.084,.098,-.026]],.73);
  a.tube(C.steel,[.167,.104,-.136],[.196,.389,-.17],.016,.008);
  a.tube(C.hot,[.196,.389,-.17],[.201,.428,-.179],.009,.005);
}
function tankUpper(a,s) {
  a.cylinder(C.steel,[0,.009,0],.144,.143,.226,axle);
  a.cylinder(C.zinc,[s*.129,.010,0],.081,.085,.036,axle);
  shell(a,C.navy,[[-.417,.095,.095],[-.364,.125,.137],[-.163,.135,.153],
    [-.057,.160,.149],[.061,.13,.137]],.64);
  shell(a,C.blue,[[-.236,.155,.169,0,s*.038],[-.157,.211,.206,-.019,s*.032],
    [.004,.219,.200,-.018,s*.029],[.09,.161,.142,-.012,s*.016]],.59);
  a.tube(C.zinc,[-s*.073,-.208,-.084],[-s*.061,-.398,-.080],.026,.024);
}
function tankFore(a,s) {
  a.cylinder(C.steel,[0,0,0],.105,.108,.26,axle);
  shell(a,C.white,[[-.559,.188,.166,0,s*.009],[-.487,.211,.19,0,s*.012],
    [-.207,.204,.180,0,s*.015],[-.101,.164,.157],[-.055,.115,.106]],.56);
  shell(a,C.navy,[[-.547,.178,.156],[-.485,.216,.194],[-.466,.214,.193]],.55);
  for(const x of [-.09,.09]) for(const z of [-.081,.081]){
    // Forearm points down. Reverse the Y profile so its lip faces the native salvo direction.
    flange(a,[x,-.72,z],'y',[[.201,.072],[.159,.081],[.075,.075],[.065,.079],[.008,.079],
      [0,.069],[0,.048],[.047,.046]],C.steel,20,true);
    flange(a,[x,-.72,z],'y',[[.046,.046],[.046,.001]],C.void,20,true);
  }
  face(a,C.sea,[[s*.006,-.397,.19],[s*.10,-.381,.175],[s*.151,-.191,.147],[s*.04,-.221,.186]],.02);
}

const spherePoint=(lat,angle,r=1)=>[
  .752*r*Math.cos(lat)*Math.sin(angle), .724*r*Math.sin(lat), .749*r*Math.cos(lat)*Math.cos(angle)
];
function tile(a,color,lat0,lat1,angle0,angle1,factor=1,lit=false){
  const angles=[0,.33,.67,1],steps=Math.max(2,Math.ceil(Math.abs(angle1-angle0)*8));
  a.skin(color,angles,steps,(t,u)=>spherePoint(lat0+(lat1-lat0)*t,angle0+(angle1-angle0)*u,factor),false,false,lit);
}
function pipeLine(a,color,path,r) {
  for(let i=1;i<path.length;i++) a.tube(color,path[i-1],path[i],r,r,9);
}
function ballBody(a) {
  // Replaceable curved shell segments, fitted over a dark pressure vessel. UV gaps are real seams.
  a.ball(C.shade,[0,0,0],[.736,.706,.733]);
  const lats=[-1.48,-.90,-.41,-.14,.25,.66,1.04,1.49];
  const paint=[0xc5994f,0xd1a34f,0xd6aa5e,0xc99c4d,0xd9af60,0xcda059,0xdbaf65];
  for(let k=0;k<lats.length-1;k++){
    const n=[6,8,9,10,9,8,6][k],offset=(k%2)*PI/n;
    for(let j=0;j<n;j++){
      const start=j*TAU/n+offset;
      tile(a,paint[(k*4+j*2+(j%3))%paint.length],lats[k]+.0055,lats[k+1]-.0055,
        start+.007,start+TAU/n-.007,1);
    }
  }
  // Metal peeks through at panel edges and along the two forehead grabs.
  for(let i=0;i<35;i++){
    const lat=Math.sin(2.287*i)*.96, angle=.317+i*2.624;
    if(Math.cos(angle)>.68&&lat<.42&&lat>-.61)continue;
    tile(a,i%4?0xb48a46:C.zinc,lat,lat+.010+(i%3)*.005,angle,angle+.035+(i%6)*.012,1.003);
  }
  for(const s of sides){
    a.cylinder(C.steel,[s*.711,-.225,.201],.143,.162,.194,axle,20);
    a.cylinder(C.zinc,[s*.782,-.225,.201],.092,.097,.075,axle,16);
    pipeLine(a,C.steel,[[s*.257,.363,.595],[s*.284,.470,.608],[s*.402,.486,.497],[s*.408,.408,.484]],.022);
    const p=[s*.471,.165,.562];
    flange(a,p,'z',[[0,.092],[.038,.10],[.063,.09],[.066,.064],[.035,.062]],C.tyre);
    a.ball(s>0?C.lamp:C.aqua,[p[0],p[1],p[2]+.041],[.058,.058,.027],true);
    a.cylinder(C.steel,[s*.296,-.188,-.615],.186,.187,.246,fore,22);
    // Exhaust bells open toward the back of the pod.
    flange(a,[s*.296,-.188,0],'z',[[-.680,.132],[-.746,.142],[-.848,.197],[-.871,.194],
      [-.871,.159],[-.814,.142],[-.742,.094]],C.tyre,24,true);
    a.cylinder(C.plum,[s*.296,-.188,-.75],.092,.092,.022,fore);
  }
  // A circular pressure window is glazed over a recessed dark socket. Coating colour
  // varies across the convex ellipsoid, with reflected panes following the curvature.
  const cy=-.094;
  flange(a,[0,cy,0],'z',[[.583,.351],[.637,.400],[.690,.408],[.736,.368],[.756,.317],
    [.756,.285],[.708,.267]],C.shade,36);
  flange(a,[0,cy,0],'z',[[.702,.364],[.732,.377],[.754,.358],[.769,.321],[.755,.311]],C.white,40);
  flange(a,[0,cy,0],'z',[[.717,.313],[.759,.319],[.778,.290],[.773,.265]],C.void,40);
  const radius=.280,Z=.754,bulge=.095;
  function glass(t,q) {return [radius*t*Math.sin(q),cy+radius*t*Math.cos(q),Z+bulge*Math.sqrt(Math.max(0,1-t*t))];}
  const shades=[0x406c70,0x43777c,0x477e82,0x497f83,0x477b7f,0x416c70,0x324f57,0x263d46];
  for(let i=0;i<8;i++){
    const lo=i/8,hi=(i+1)/8;
    a.skin(shades[i],[lo,(lo+hi)/2,hi],40,(t,u)=>glass(t,TAU*u),true);
  }
  for(const [r0,r1,ang,span,col] of [[.45,.56,4.99,1.10,0x86b9b9],[.66,.70,5.02,.90,0x88b3b1],
    [.76,.83,2.23,.70,0x587e80]]) {
    a.skin(col,[r0,r1],14,(r,u)=>{const p=glass(r,ang+u*span);p[2]+=.002;return p;});
  }
  for(let i=0;i<8;i++){
    const q=i*TAU/8;
    a.cylinder(C.steel,[Math.sin(q)*.345,cy+Math.cos(q)*.345,.757],.013,.014,.014,fore,8);
  }
  shell(a,C.steel,[[-.817,.255,.301,-.033],[-.761,.303,.325,-.041],
    [-.607,.349,.317,-.039],[-.546,.269,.282,-.040]],.56,20);
  for(const s of sides){
    a.cylinder(C.tyre,[s*.179,-.791,-.038],.088,.108,.122,undefined,16);
    a.cylinder(C.zinc,[s*.179,-.836,-.038],.105,.111,.024,undefined,16);
    a.cylinder(C.void,[s*.179,-.852,-.038],.079,.079,.01,undefined,16);
  }
  // Personnel rescue markings stencilled around both sides of the sphere.
  for(const mid of [1.29,-1.32]){
    tile(a,C.white,.137,.258,mid-.215,mid+.215,1.005);
    tile(a,C.white,.034,.362,mid-.066,mid+.066,1.006);
  }
  for(let i=0;i<4;i++)tile(a,C.steel,.319+i*.051,.343+i*.051,PI-.29,PI+.29,1.006);
}
function ballGun(a) {
  a.cylinder(C.steel,[0,.023,0],.227,.257,.113,undefined,20);
  shell(a,C.tyre,[[.026,.134,.173],[.109,.181,.218,-.032],[.382,.179,.206,-.038],
    [.527,.128,.159,-.024]],.52,20);
  for(const s of sides){
    shell(a,s>0?C.ochre:C.shade,[[.112,.038,.155,-.054,s*.160],[.179,.058,.183,-.041,s*.157],
      [.347,.051,.193,-.055,s*.151],[.435,.039,.143,-.050,s*.138]],.44,16);
    a.cylinder(C.zinc,[s*.193,.190,-.013],.058,.060,.026,axle,16);
  }
  bore(a,[0,0,0],'y',.451,1.55,.077);
  flange(a,[0,0,0],'y',[[.475,.115],[.513,.128],[.751,.101],[.782,.087]],C.steel,18);
  a.cylinder(C.shade,[0,.853,0],.088,.090,.057,undefined,16);
  a.tube(C.zinc,[.098,.42,-.069],[.072,.753,-.047],.017,.013);
  a.box(C.zinc,[-.055,.272,-.225],[.169,.158,.079]);
  a.box(C.ochre,[-.042,.27,-.272],[.122,.099,.019]);
}
function ballArm(a,s,forearm) {
  const reach=forearm?.44:.48,bracket=forearm?.077:.09;
  a.cylinder(C.tyre,[0,-.002,0],.088,.088,.190,axle);
  a.cylinder(C.ochre,[s*.104,-.002,0],.068,.067,.033,axle,16);
  a.cylinder(C.zinc,[s*.125,-.002,0],.027,.027,.013,axle,10);
  // Open triangulated manipulator booms; the hydraulic rod can be seen through the frame.
  for(const e of sides){
    const z=e*(forearm?.043:.056);
    a.tube(C.steel,[s*bracket,-.037,z],[s*bracket*.49,-reach+.047,z],.033,.029,10);
    a.tube(C.steel,[-s*bracket*.61,-.042,z],[-s*bracket*.43,-reach+.032,z],.029,.028,10);
  }
  a.tube(C.shade,[s*bracket*.58,-.087,.070],[-s*bracket*.30,-reach+.10,.066],.034,.033,12);
  a.tube(C.zinc,[-s*bracket*.30,-reach+.10,.066],[-s*bracket*.64,-reach+.032,.071],.019,.017);
  shell(a,forearm?C.white:C.ochre,[[-reach+.044,.071,.083],[-reach+.102,.083,.085],
    [-reach+.141,.064,.073]],.45,12);
  a.tube(C.tyre,[-s*.092,-.037,-.036],[-s*.095,-reach*.55,-.077],.021,.022,8);
  a.tube(C.tyre,[-s*.095,-reach*.55,-.077],[-s*.039,-reach+.025,-.035],.022,.019,8);
}
function ballClaw(a,s) {
  shell(a,C.shade,[[-.120,.110,.089,.010],[-.039,.119,.102], [.044,.067,.070]],.53,16);
  a.cylinder(C.steel,[0,-.093,.009],.058,.058,.237,axle,16);
  for(const t of [-1,1]){
    const x=t*.061;
    a.tube(C.ochre,[x,-.103,.065],[x*1.36,-.235,.122],.040,.034,7);
    a.tube(C.zinc,[x*1.36,-.235,.122],[x*1.18,-.341,.110],.034,.024,7);
    a.tube(C.tyre,[x*1.18,-.341,.110],[x*.94,-.363,.054],.025,.011,7);
  }
  a.tube(C.ochre,[s*.014,-.084,-.070],[s*.027,-.203,-.126],.047,.040,8);
  a.tube(C.zinc,[s*.027,-.203,-.126],[s*.021,-.306,-.075],.040,.022,8);
  a.tube(C.tyre,[s*.021,-.306,-.075],[s*.012,-.320,-.015],.023,.009,7);
}

function rifle(a) {
  // Fore-mounted beam accelerator, shoulder stock, selector hood and reversible sling bar.
  shell(a,C.steel,[[-.063,.065,.329,.145],[-.032,.083,.354,.153],[.106,.089,.354,.155],
    [.151,.059,.304,.148]],.43,20);
  shell(a,C.tyre,[[-.070,.084,.125,.32],[-.042,.093,.153,.32],[.076,.087,.15,.32]],.46,20);
  a.tube(C.steel,[0,.044,-.205],[0,.055,-.400],.054,.074,10);
  a.box(C.tyre,[0,.026,-.416],[.151,.18,.075],[.14,0,0]);
  a.tube(C.tyre,[0,.013,.052],[0,-.204,-.012],.052,.046,8);
  a.tube(C.zinc,[0,-.151,.010],[0,-.127,.117],.013,.013,8);
  a.tube(C.zinc,[0,-.127,.117],[0,-.010,.151],.013,.013,8);
  a.cylinder(C.navy,[0,.05,.625],.082,.065,.36,fore,14);
  bore(a,[0,.05,0],'z',.720,1.5,.047);
  a.cylinder(C.zinc,[0,.05,.955],.060,.056,.086,fore,16);
  a.box(C.ox,[0,.159,.282],[.123,.051,.246]);
  a.cylinder(C.tyre,[0,.21,.188],.054,.055,.237,fore,16);
  a.cylinder(C.lamp,[0,.21,.314],.032,.032,.010,fore,16,true);
  for(let k=0;k<4;k++)a.box(C.zinc,[.090,.040,.167+k*.059],[.011,.064,.018],[-.22,0,0]);
}

const built = new WeakMap();
function storage(T) {
  let result=built.get(T);
  if(!result){result=new Map();built.set(T,result);}
  return result;
}

export function buildArtillery(T,def,id) {
  const store=storage(T);
  if(store.has(id))return store.get(id);
  const models={
    guncannon:{hips:gcHips,torso:gcTorso,cannons:gcGuns,head:gcHead,uArm:gcUpper,fArm:gcFore,hand,thigh:gcThigh,shin:gcShin},
    guntank:{hips:tankHips,torso:tankTorso,head:tankHead,uArm:tankUpper,fArm:tankFore},
    ball:{torso:ballBody,head:ballGun,uArm:(a,s)=>ballArm(a,s,false),fArm:(a,s)=>ballArm(a,s,true),hand:ballClaw}
  };
  const model=models[id];
  if(!model)return null;
  const parts={};
  for(const name of Object.keys(def.parts)){
    const joint=name.replace(/[LR]$/,'');
    const draw=model[joint];
    if(!draw){parts[name]={solid:null,glow:null};continue;}
    const a=casting(T,1);
    draw(a,name.endsWith('L')?1:-1);
    parts[name]=a.end();
    for(const [section,g] of Object.entries(parts[name]))if(g)g.name=id+'/'+name+'/'+section;
  }
  store.set(id,parts);
  return parts;
}
export function artilleryGear(T,id,part) {
  if(id!=='guncannon'||part!=='rifle')return null;
  const cache=storage(T),key='guncannon/rifle';
  if(!cache.has(key)){
    const a=casting(T,1);rifle(a);
    const g=a.end();g.solid.name=key;cache.set(key,g);
  }
  return cache.get(key);
}
