(()=>{'use strict';
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d'),mini=document.querySelector('#minimap'),mctx=mini.getContext('2d');
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let W=innerWidth,H=innerHeight,DPR=1,gameStarted=false,playing=false,dialogueOpen=false,modalOpen=false,last=0,clock=0,toastTimer=0,ambience=null,audioOn=true;
const state={x:450,y:475,hp:100,xp:0,level:1,coins:0,chapter:0,mission:0,sideDone:[],relics:[],clues:0,relationships:{hakim:0,layla:0},flags:{},weather:0,horse:false,language:'English'};
const keys={},world={w:1220,h:860},objective={x:475,y:495};
const mainMissions=[
['A Letter in the Dust','Find the old letter in the courtyard.','Search the courtyard for the letter your father left behind.'],
['The Scholar of Bab al-Talism','Find Hakim near the old observatory.','Hakim may know the meaning of the seal.'],
['Ink Beneath the Market','Find three traces of the Black Veil in the bazaar.','Ask around the market and inspect the marked stall.'],
['A Name in the Ledger','Bring the cipher ledger to Hakim.','The merchant’s ledger is written in a cipher.'],
['The Road Beyond the Walls','Meet Layla at the eastern gate.','A desert guide waits beyond the city walls.'],
['Whispers in the Sand','Reach the abandoned village.','Follow the old caravan trail to the east.'],
['The Waterless Well','Search the ruined village well.','Something was hidden beneath the stones.'],
['A Map of Ash','Collect the three fragments.','The route to the fortress was torn apart.'],
['The Mountain Pass','Cross the high pass.','Stay alert; the path is watched.'],
['The Forgotten Fortress','Find the fortress entrance.','The old records are somewhere inside.'],
['The Keeper’s Seal','Solve the four-star lock.','Rotate the stone markers into alignment.'],
['Names in the Dark','Read the fortress archive.','The Black Veil reaches into the palace.'],
['The Price of Trust','Confront your companion.','Choose what truth to believe.'],
['A City Below','Find the hidden stair beneath the mosque.','The father’s symbol marks the way down.'],
['River Under Stone','Follow the underground current.','The river leads deeper into the forgotten city.'],
['The Silent Library','Recover the archivist’s journal.','Knowledge survives where empires fall.'],
['A Door Without a Key','Open the seven-vault chamber.','Listen to the water; it remembers.'],
['The First Memory','Uncover the truth of Zayn’s family.','The past is not the story you were told.'],
['The Veil’s Hand','Infiltrate the governor’s residence.','Learn who commands the city’s shadow.'],
['A Brother’s Choice','Decide whom to protect.','Your choice will change who stands beside you.'],
['The Black Standard','Reach the old palace before midnight.','The Veil has gathered its inner circle.'],
['The Last Witness','Find the hidden witness.','One voice can still change the ending.'],
['The Empty Throne','Enter the audience chamber.','The leader waits behind the carved screen.'],
['The Face Beneath','Discover the identity of the Veil’s leader.','Some truths cut deeper than any blade.'],
['The City Holds Its Breath','Choose what to reveal to Baghdad.','The people deserve a truth they can carry.'],
['The Ashes of Power','Stop the final ritual.','There is no clean victory.'],
['The River’s Verdict','Choose the artifact’s fate.','Preserve it, destroy it, or let the city decide.'],
['Dawn Over Baghdad','Face the final consequence.','Your journey ends where the river meets the sun.'],
['The House Remembers','Return to the family courtyard.','A home is made by those who remain.'],
['The Shadow Lifts','Complete your tale.','Baghdad remembers the name of Zayn.']
];
const sideNames=['The Copper Seller','A Missing Caravan','A Stolen Prayer Bead','The Baker’s Debt','A Song for Farah','The Silent Water Carrier','Three Lost Goats','The Blue Tile','A Letter from Basra','The Old Soldier’s Promise','The Lantern Maker','A Mother’s Remedy','The Broken Astrolabe','A Merchant’s Map','The Poet at the Gate','A Name Carved in Stone','The Weaver’s Thread','A Horse Called Moon','The Date Farmer','A Child’s Secret','The Unpaid Guard','The River’s Gift','The Scholar’s Ink','A Feast for Strangers','The Empty House','The Watchman’s Riddle','The Spice Thief','A Broken Bridge','The Falconer’s Apprentice','The Blind Musician','A Well Gone Dry','A Lost Wedding Ring','The Potter’s Mark','A Garden in Winter','The Quiet Minaret','A Bundle of Papers','The Last Storyteller','The Stonemason’s Son','The Red Scarf','The Absent Calligrapher','A Favor Returned','The Moonlit Stable','The Unmarked Grave','The Governor’s Seal','A Small Kindness','The Hidden Courtyard','The Stranger’s Coin','A Basket of Pomegranates','The Night Watch','The City’s First Light'];
const sideMissions=sideNames.map((n,i)=>({name:n,done:false,description:['Help a resident with a small trouble that matters more than it seems.','Ask around the neighborhood and follow the clues.','Find the person who can set this right.'][i%3]}));
let activeMission=0;
const interactables=[
 {id:'letter',type:'letter',x:475,y:495,r:45,label:'FATHER’S LETTER',done:false},
 {id:'hakim',type:'scholar',x:785,y:342,r:55,label:'HAKIM',done:false},
 {id:'clue1',type:'clue',x:740,y:570,r:45,label:'MARKET STALL',done:false},
 {id:'clue2',type:'clue',x:920,y:470,r:45,label:'INKED SEAL',done:false},
 {id:'clue3',type:'clue',x:650,y:645,r:45,label:'LEDGER SCRAP',done:false},
 {id:'ledger',type:'ledger',x:975,y:618,r:45,label:'CIPHER LEDGER',done:false},
 {id:'layla',type:'ally',x:1085,y:670,r:55,label:'LAYLA',done:false},
 {id:'horse',type:'horse',x:575,y:700,r:45,label:'DESERT HORSE',done:false},
];
const npcs=[{x:785,y:342,name:'Hakim',kind:'scholar',color:'#82735c'},{x:1085,y:670,name:'Layla',kind:'ally',color:'#584d3b'},{x:710,y:540,name:'Merchant',kind:'civilian',color:'#766249'},{x:905,y:442,name:'Guard',kind:'guard',color:'#59614a'},{x:1130,y:350,name:'Guard',kind:'guard',color:'#59614a'},{x:650,y:665,name:'Traveler',kind:'civilian',color:'#997b55'}];
const buildings=[];
function addBuilding(x,y,w,d,h,type='house',seed=1){buildings.push({x,y,w,d,h,type,seed})}
// Courtyard / home district
addBuilding(320,315,190,116,74,'palace',1);addBuilding(285,430,85,96,51,'house',2);addBuilding(522,350,95,105,54,'house',3);addBuilding(343,565,106,88,52,'house',4);addBuilding(535,570,96,110,66,'mosque',5);
// Market and densely packed old city
addBuilding(625,265,110,92,58,'market',6);addBuilding(744,240,112,100,67,'tower',7);addBuilding(870,300,105,120,60,'house',8);addBuilding(640,390,96,75,51,'market',9);addBuilding(790,420,120,91,63,'palace',10);addBuilding(963,350,120,88,58,'house',11);addBuilding(1032,490,100,92,57,'tower',12);addBuilding(854,570,110,98,59,'market',13);addBuilding(712,680,115,92,53,'house',14);addBuilding(1015,690,130,105,64,'mosque',15);addBuilding(424,710,112,91,53,'house',16);
// Horizon silhouettes
for(let i=0;i<30;i++){const x=90+(i*173)%1070,y=55+((i*89)%185);addBuilding(x,y,65+(i*17)%55,55+(i*31)%45,40+(i*13)%48,i%11===0?'tower':'house',i+20)}
const rng=(n)=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px'}
addEventListener('resize',resize);resize();
function worldTransform(c,scale=1){const sx=(state.x-state.y)*.72,sy=(state.x+state.y)*.36;c.setTransform(DPR*scale*.72,DPR*scale*.36,-DPR*scale*.72,DPR*scale*.36,DPR*(W/2-sx*scale),DPR*(H*.48-sy*scale))}
function poly(c,pts,fill,stroke=null,lw=1){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function drawGroundOld(){ctx.fillStyle='#776347';ctx.fillRect(-1400,-1200,4000,3000);
 // baked-earth tiles and scattered grit
 for(let y=-700;y<1250;y+=42)for(let x=-700;x<1550;x+=46){const r=rng(x*2+y);if(r>.40){ctx.fillStyle=r>.84?'#b39260':r>.63?'#92784f':'#826a47';ctx.globalAlpha=.09+r*.08;ctx.fillRect(x+((y/42|0)%2)*12,y,42,38);ctx.globalAlpha=1}if(r>.974){ctx.fillStyle='#c0a273';ctx.globalAlpha=.45;ctx.fillRect(x+11,y+19,3,2);ctx.globalAlpha=1}}
 // ancient limestone road winding across the city
 ctx.beginPath();ctx.moveTo(180,500);ctx.bezierCurveTo(360,430,470,520,625,480);ctx.bezierCurveTo(760,450,820,500,1025,444);ctx.lineTo(1015,525);ctx.bezierCurveTo(842,575,744,515,620,540);ctx.bezierCurveTo(470,575,343,497,185,572);ctx.closePath();ctx.fillStyle='#b09a73';ctx.fill();ctx.globalAlpha=.15;ctx.fillStyle='#e0cca1';ctx.fillRect(250,520,570,3);ctx.globalAlpha=1;
 // bazaar crossway
 ctx.fillStyle='#aa9167';ctx.beginPath();ctx.moveTo(575,245);ctx.lineTo(680,205);ctx.lineTo(1080,622);ctx.lineTo(1008,672);ctx.closePath();ctx.fill();ctx.globalAlpha=.22;for(let k=0;k<9;k++){ctx.fillStyle=k%2?'#68573f':'#d1b482';ctx.fillRect(650+k*42,330+k*32,28,5)}ctx.globalAlpha=1;
 // Tigris river on far eastern edge
 const grad=ctx.createLinearGradient(1060,0,1260,0);grad.addColorStop(0,'#506052');grad.addColorStop(.24,'#54716a');grad.addColorStop(.72,'#506b63');grad.addColorStop(1,'#343f38');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(1120,-100);ctx.bezierCurveTo(1080,120,1170,280,1115,480);ctx.bezierCurveTo(1060,680,1170,880,1105,1070);ctx.lineTo(1350,1100);ctx.lineTo(1360,-100);ctx.closePath();ctx.fill();ctx.globalAlpha=.16;ctx.strokeStyle='#c8c19b';ctx.lineWidth=2;for(let i=0;i<18;i++){let y=-40+i*62,x=1155+(i%3)*25;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+27,y+9,x+40,y-7,x+66,y+3);ctx.stroke()}ctx.globalAlpha=1;
 // bridge
 poly(ctx,[[1010,460],[1102,432],[1134,500],[1043,530]],'#9c8058','#d2b889',3);for(let i=0;i<5;i++){let t=i/4;let x=1018+t*103,y=460-t*28;ctx.fillStyle='#dfc79a';ctx.beginPath();ctx.ellipse(x,y,7,3,0,0,Math.PI*2);ctx.fill()}
 // canal and scattered plants
 for(let i=0;i<180;i++){let x=rng(i+80)*220+90,y=rng(i+280)*800-100;if(rng(i+480)>.71){ctx.fillStyle='#4a5035';ctx.globalAlpha=.35;ctx.beginPath();ctx.ellipse(x,y,2+rng(i)*3,1.4,0,0,7);ctx.fill();ctx.globalAlpha=1}}
}
function drawBuildingOld(b){if(drawSpecialBuilding(b))return;const{x,y,w,d,h,type,seed}=b;const base='#806a4e',shadow='rgba(30,22,14,.25)';ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(x+w*.48,y+d*.64,w*.72,d*.48,0,0,Math.PI*2);ctx.fill();
 // volume walls, with front and right shaded planes
 poly(ctx,[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],'#ad936c');poly(ctx,[[x+w,y],[x+w+22,y-14],[x+w+22,y+d-12],[x+w,y+d]],'#786448');poly(ctx,[[x,y],[x+22,y-14],[x+w+22,y-14],[x+w,y]],'#d1b88d');
 // windows / doors
 const num=Math.max(1,Math.floor(w/37));for(let i=0;i<num;i++){let wx=x+14+i*(w-27)/num;ctx.fillStyle='#3b3026';ctx.beginPath();ctx.roundRect(wx,y+d-22,9,18,5);ctx.fill();ctx.fillStyle='#d0ad71';ctx.fillRect(wx+3,y+d-11,2,2);if(rng(seed+i)>.52){ctx.fillStyle='#594632';ctx.fillRect(wx,y+d-38,8,6)}}
 if(type==='palace'){poly(ctx,[[x-9,y-4],[x+w*.48,y-d*.51],[x+w+12,y-4],[x+w,y+1],[x,y+1]],'#c3aa7e','#ead1a0',2);ctx.fillStyle='#a8834e';ctx.fillRect(x+w*.42,y-d*.28,w*.16,14);for(let i=0;i<5;i++){let px=x+18+i*(w-40)/4;ctx.fillStyle='#907952';ctx.fillRect(px,y-6,4,d*.75)}}
 else if(type==='mosque'){poly(ctx,[[x-10,y],[x+w*.5,y-d*.58],[x+w+10,y]],'#98805c','#d8c295',2);ctx.beginPath();ctx.ellipse(x+w*.5,y-d*.28,w*.23,d*.16,0,Math.PI,Math.PI*2);ctx.fillStyle='#b98e52';ctx.fill();ctx.fillStyle='#d6bd8e';ctx.fillRect(x+w*.5-2,y-d*.65,4,12);ctx.beginPath();ctx.arc(x+w*.5,y-d*.65,3,0,7);ctx.fill();ctx.fillStyle='#a88b5c';ctx.fillRect(x+w*.82,y-d*.5,10,d*.48);ctx.fillStyle='#c6ad7d';ctx.fillRect(x+w*.79,y-d*.52,16,4)}
 else if(type==='tower'){poly(ctx,[[x-4,y],[x+w*.5,y-d*.45],[x+w+5,y],[x+w,y+5],[x,y+5]],'#ad956b');ctx.fillStyle='#c3a96e';ctx.beginPath();ctx.ellipse(x+w*.5,y-d*.24,w*.22,d*.12,0,Math.PI,Math.PI*2);ctx.fill();for(let j=0;j<3;j++){ctx.fillStyle='#554733';ctx.fillRect(x+w*.48,y-d*.25+j*10,7,5)}}
 else if(type==='market'){poly(ctx,[[x-8,y+2],[x+w*.5,y-d*.38],[x+w+8,y+2]],'#765943');ctx.fillStyle='#bb8d52';ctx.beginPath();ctx.ellipse(x+w*.5,y-d*.18,w*.49,d*.24,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#e0c28b';ctx.fillRect(x+9,y-5,w-18,4);for(let j=0;j<3;j++){ctx.fillStyle=['#a14f34','#b79a5d','#58705b'][j];ctx.fillRect(x+13+j*w/3,y+d-6,w/3-5,6)}}
 else{poly(ctx,[[x-4,y],[x+w*.5,y-d*.32],[x+w+4,y],[x+w,y+4],[x,y+4]],'#bd9e6b','#dfc899',1);if(seed%3===0){ctx.fillStyle='#b98e54';ctx.beginPath();ctx.ellipse(x+w*.5,y-d*.16,w*.18,d*.13,0,Math.PI,Math.PI*2);ctx.fill()}}
 // weathered plaster patches and sunlit edge
 ctx.globalAlpha=.22;ctx.fillStyle='#e8d2a4';for(let i=0;i<9;i++){let px=x+rng(seed*10+i)*w,py=y+rng(seed*20+i)*d;ctx.fillRect(px,py,3+rng(i)*6,2)}ctx.globalAlpha=1;
}
function drawCrate(x,y,color='#926e46'){poly(ctx,[[x,y],[x+12,y-7],[x+25,y],[x+13,y+7]],'#c2a06d');poly(ctx,[[x,y],[x+13,y+7],[x+13,y+19],[x,y+12]],color);poly(ctx,[[x+13,y+7],[x+25,y],[x+25,y+12],[x+13,y+19]],'#674f35');ctx.strokeStyle='#d2b783';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+4,y+4);ctx.lineTo(x+4,y+13);ctx.moveTo(x+21,y+4);ctx.lineTo(x+21,y+13);ctx.stroke()}
function drawMarketCanopy(x,y,color){ctx.fillStyle='#403528';ctx.fillRect(x-4,y-18,4,35);ctx.fillRect(x+38,y-18,4,35);poly(ctx,[[x-8,y-23],[x+39,y-23],[x+45,y-13],[x-3,y-13]],color);ctx.globalAlpha=.35;for(let i=0;i<4;i++){ctx.fillStyle='#f1d5a2';ctx.fillRect(x+i*11-4,y-23,2,10)}ctx.globalAlpha=1}
function drawHumanOld(x,y,kind,color,player=false){ctx.save();ctx.translate(x,y);ctx.fillStyle='#271e15';ctx.globalAlpha=.3;ctx.beginPath();ctx.ellipse(0,7,12,7,0,0,7);ctx.fill();ctx.globalAlpha=1;
 // robes and shoulders
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-9,-2);ctx.quadraticCurveTo(-12,-12,-7,-20);ctx.lineTo(7,-20);ctx.quadraticCurveTo(12,-12,9,-2);ctx.lineTo(11,4);ctx.quadraticCurveTo(0,9,-11,4);ctx.closePath();ctx.fill();ctx.strokeStyle=player?'#d2b476':'#c3a878';ctx.lineWidth=player?1.5:.7;ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(1,5);ctx.stroke();ctx.fillStyle=player?'#22211f':'#9c7950';ctx.beginPath();ctx.ellipse(0,-23,6,7,0,0,7);ctx.fill();ctx.fillStyle=kind==='guard'?'#403c30':'#352b24';ctx.beginPath();ctx.ellipse(0,-25,7,4,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#d6ad7b';ctx.fillRect(3,-24,1,1);if(player){ctx.fillStyle='#bb995f';ctx.fillRect(-11,-10,3,14);ctx.fillStyle='#e1c995';ctx.fillRect(-11,-11,4,2)}else if(kind==='scholar'){ctx.fillStyle='#dbc78f';ctx.fillRect(-7,-29,14,3)}ctx.restore()}
function drawLetter(x,y){ctx.save();ctx.translate(x,y);ctx.rotate(-.18);ctx.fillStyle='#33241866';ctx.fillRect(-9,-4,20,15);ctx.fillStyle='#dfcca2';ctx.fillRect(-9,-8,17,12);ctx.strokeStyle='#a17d4c';ctx.lineWidth=.7;ctx.strokeRect(-7,-6,13,8);ctx.fillStyle='#8f382a';ctx.beginPath();ctx.arc(1,0,2.4,0,7);ctx.fill();ctx.fillStyle='#e0c991';ctx.beginPath();ctx.arc(1,0,1,0,7);ctx.fill();ctx.restore()}
function drawCityWorld(){const scale=Math.min(1.34,Math.max(.82,Math.min(W/960,H/640)*1.14));worldTransform(ctx,scale);drawGround();for(const b of [...buildings].sort((a,b)=>a.x+a.y-(b.x+b.y)))drawBuilding(b);
 drawMarketCanopy(685,518,'#a24f38');drawMarketCanopy(735,547,'#b7955e');drawMarketCanopy(928,478,'#526c5c');drawMarketCanopy(878,510,'#8b4937');drawCrate(702,564,'#7f5736');drawCrate(952,507,'#89683e');drawCrate(658,604,'#795638');
 // lamps, palms, rugs
 for(let i=0;i<13;i++){let x=245+i*67,y=387+(i%3)*19;ctx.fillStyle='#4a3827';ctx.fillRect(x,y-21,3,23);ctx.fillStyle='#e3b55f';ctx.beginPath();ctx.arc(x+1,y-22,3,0,7);ctx.fill();ctx.globalAlpha=.22;ctx.fillStyle='#ffb84c';ctx.beginPath();ctx.arc(x+1,y-22,10,0,7);ctx.fill();ctx.globalAlpha=1}
 for(const r of [[650,559],[900,527],[782,601]]){ctx.fillStyle='#a64f37';ctx.fillRect(r[0],r[1],32,17);ctx.globalAlpha=.5;ctx.strokeStyle='#e0bd86';ctx.strokeRect(r[0]+4,r[1]+3,24,11);ctx.globalAlpha=1}
 // Sort people and quest items into scene depth
 const actors=[...npcs.map(n=>({x:n.x,y:n.y,draw:()=>drawHuman(n.x,n.y,n.kind,n.color)})),{x:state.x,y:state.y,draw:()=>drawHuman(state.x,state.y,'player','#302b27',true)}].sort((a,b)=>a.x+a.y-(b.x+b.y));for(const a of actors)a.draw();
 drawBackActors();
 drawObjectiveMarker();drawSideMarker();drawRelicsForRegion();
 for(const it of interactables){if(it.id!=='letter'||it.done)continue;let pulse=.75+Math.sin(clock*3+it.x)*.18;ctx.globalAlpha=pulse;ctx.strokeStyle='#dfbe73';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(it.x,it.y+1,11,6,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;drawLetter(it.x,it.y-7)}
 drawAtmosphereParticles();ctx.setTransform(1,0,0,1,0,0);applyLighting();
}
function drawHorse(x,y){ctx.save();ctx.translate(x,y);ctx.fillStyle='#261c14';ctx.globalAlpha=.3;ctx.beginPath();ctx.ellipse(1,6,18,7,0,0,7);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#68452d';ctx.beginPath();ctx.ellipse(0,-2,16,8,-.12,0,7);ctx.fill();ctx.fillRect(11,-10,7,14);ctx.beginPath();ctx.ellipse(18,-11,5,4,0,0,7);ctx.fill();ctx.strokeStyle='#302218';ctx.lineWidth=2;for(let i=-1;i<2;i++){ctx.beginPath();ctx.moveTo(i*8,-1);ctx.lineTo(i*9,10);ctx.stroke()}ctx.restore()}

// ───────────────────────────────────────────────────────────────────────────
//  REGIONS · a hand-painted isometric Baghdad and its surrounding lands
// ───────────────────────────────────────────────────────────────────────────
let region='city';
const rb=(x,y,w,d,h,type,seed=1)=>({x,y,w,d,h,type,seed});
const CITY_BUILDINGS=buildings.filter(b=>b.seed<20);
// palms and shade trees soften the stone city
[[588,506,'tree',31],[636,472,'tree',32],[946,545,'tree',33],[1126,606,'tree',34],[252,586,'tree',35],[668,662,'tree',36],[1088,454,'tree',37],[1150,716,'tree',38],[806,650,'tree',39],[116,420,'tree',40],[302,650,'tree',41],[402,458,'tree',42],[1002,782,'tree',43]].forEach(([x,y,t,s],i)=>CITY_BUILDINGS.push(rb(x,y,30,24,46+s%3*6,t,s+i)));
const regionBuildings={
 city:CITY_BUILDINGS,
 desert:[
  rb(270,255,75,56,35,'ruin',1),rb(360,235,62,48,26,'ruin',2),rb(395,330,70,52,30,'ruin',3),
  rb(410,420,52,40,22,'well',4),
  rb(600,300,80,62,44,'ruin',5),rb(700,270,50,42,52,'pillar',6),rb(670,340,35,35,38,'column',7),
  rb(930,160,120,80,148,'mountain',8),rb(1045,215,90,70,132,'mountain',9),rb(905,245,58,88,84,'cliff',10),rb(1075,150,80,100,162,'mountain',11),
  rb(820,560,76,54,34,'tent',12),rb(870,612,66,48,30,'tent',13),rb(790,650,70,48,30,'tent',14),
  rb(180,520,55,45,30,'ruin',15),rb(160,580,70,50,24,'ruin',16),rb(760,450,28,24,16,'crate',17),rb(602,372,34,26,18,'campfire',18),
  rb(300,180,70,50,38,'cliff',19),rb(60,700,110,70,60,'cliff',20)
 ],
 fortress:[
  rb(180,200,862,26,112,'fortwall',1),rb(180,640,862,26,112,'fortwall',2),rb(180,200,26,466,112,'fortwall',3),rb(1016,200,26,466,112,'fortwall',4),
  rb(536,622,128,54,98,'gate',5),rb(168,186,86,86,152,'ftower',6),rb(966,186,86,86,152,'ftower',7),rb(168,600,86,86,152,'ftower',8),rb(966,600,86,86,152,'ftower',9),
  rb(650,286,164,92,108,'keep',10),rb(694,432,40,34,46,'brazier',11),rb(432,420,40,34,46,'brazier',12),rb(536,504,88,38,44,'archivewall',13),
  rb(340,530,36,32,28,'barrel',14),rb(380,560,36,32,28,'barrel',15),rb(806,574,48,42,36,'supply',16),rb(500,270,42,38,52,'pillar',17),rb(886,300,42,38,52,'pillar',18),rb(500,380,42,38,52,'pillar',19),
  rb(270,420,74,58,36,'tent',20),rb(310,475,64,48,32,'tent',21)
 ],
 underground:[
  rb(120,160,58,58,112,'cavepillar',1),rb(250,240,46,46,96,'cavepillar',2),rb(140,470,66,60,122,'cavepillar',3),rb(860,200,54,54,110,'cavepillar',4),rb(960,330,50,50,104,'cavepillar',5),rb(1000,640,54,54,100,'cavepillar',6),rb(710,700,44,44,94,'cavepillar',7),rb(470,260,48,48,102,'cavepillar',8),
  rb(590,306,128,82,86,'library',9),rb(752,500,110,86,88,'vault',10),rb(170,660,104,68,78,'stair',11),rb(430,470,68,52,44,'altar',12),rb(300,690,74,52,42,'cavewall',13),rb(78,350,58,96,158,'cavewall',14),rb(1102,360,64,96,168,'cavewall',15),rb(630,110,84,58,136,'cavewall',16),
  rb(552,566,34,30,42,'brazier',17),rb(700,470,34,30,42,'brazier',18),rb(288,382,34,30,42,'brazier',19),rb(870,628,34,30,42,'brazier',20)
 ]
};
regionBuildings.fortress.push(rb(550,752,40,34,46,'brazier',22),rb(690,748,48,42,36,'supply',23),rb(506,704,38,34,58,'pillar',24),rb(700,676,38,34,58,'pillar',25),rb(692,700,36,32,58,'pillar',26),rb(232,738,74,58,36,'tent',27));
regionBuildings.underground.push(rb(364,744,46,46,102,'cavepillar',21),rb(68,688,52,52,114,'cavepillar',22),rb(334,684,34,30,42,'brazier',23),rb(132,612,38,32,50,'altar',24),rb(896,712,40,34,44,'brazier',25));
const regionNpcs={
 city:npcs,
 desert:[{x:330,y:260,name:'Villager',kind:'civilian',color:'#8c7556'},{x:870,y:545,name:'Layla',kind:'ally',color:'#584d3b'},{x:590,y:430,name:'Wanderer',kind:'civilian',color:'#71624e'},{x:740,y:370,name:'Caravan Guard',kind:'guard',color:'#5a614a'}],
 fortress:[{x:850,y:360,name:'Archivist',kind:'scholar',color:'#81725e'},{x:430,y:440,name:'Ghost of the Watch',kind:'guard',color:'#4f5548'},{x:600,y:590,name:'Layla',kind:'ally',color:'#584d3b'}],
 underground:[{x:640,y:360,name:'Keeper of Scrolls',kind:'scholar',color:'#6f7c7e'},{x:850,y:470,name:'Layla',kind:'ally',color:'#584d3b'},{x:260,y:620,name:'Silent Monk',kind:'civilian',color:'#4f5d61'}]
};
const citySet=new Set(['palace','mosque','tower','house','market']);
function drawSpecialBuilding(b){
 const{x,y,w,d,h,type,seed}=b;
 if(citySet.has(type))return false;
 ctx.save();
 if(type==='tree'){
  const cx=x+w*.5,by=y+d*.58,sway=Math.sin(clock*1.1+seed*1.7)*3;
  ctx.fillStyle='rgba(25,20,12,.28)';ctx.beginPath();ctx.ellipse(cx+8,by+3,24,10,0,0,7);ctx.fill();
  ctx.strokeStyle='#5c4329';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,by);ctx.quadraticCurveTo(cx-4,by-h*.55,cx+sway,by-h);ctx.stroke();ctx.strokeStyle='#8b6b43';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(cx-1,by-4);ctx.quadraticCurveTo(cx-4,by-h*.5,cx+sway-1,by-h+2);ctx.stroke();
  const cy=by-h,cols=['#31452c','#3f5a37','#4f6c40','#2b3f2c','#688055'];
  for(let k=0;k<9;k++){const a=k/9*Math.PI*2+.4,ex=cx+sway+Math.cos(a)*27,ey=cy+Math.sin(a)*10-5;ctx.fillStyle=cols[k%5];ctx.beginPath();ctx.moveTo(cx+sway,cy-3);ctx.quadraticCurveTo(cx+sway+Math.cos(a)*17,cy-18+Math.sin(a)*5,ex,ey+6);ctx.quadraticCurveTo(cx+sway+Math.cos(a+.25)*14,cy-3+Math.sin(a)*5,cx+sway,cy-3);ctx.fill()}
  ctx.fillStyle='#9a7a42';for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(cx+sway-8+k*8,cy+4-k%2*6,2.4,0,7);ctx.fill()}
  ctx.restore();return true;
 }
 if(type==='ruin'){
  ctx.fillStyle='rgba(45,30,16,.22)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.6,w*.62,d*.42,0,0,7);ctx.fill();
  poly(ctx,[[x,y+d],[x+12,y-h],[x+w*.46,y-h-4],[x+w*.38,y+d]],'#b69c75');poly(ctx,[[x+w*.38,y+d],[x+w*.46,y-h-4],[x+w*.46,y+d-12],[x+w*.2,y+d+6]],'#8d7657');
  ctx.fillStyle='#c9ae84';ctx.fillRect(x+14,y-h-6,w*.38,5);
  for(let i=0;i<4;i++){let bx=x+16+i*(w-26)/3,by=y+d-10-(i%2)*5;ctx.fillStyle=i%2?'#9d8666':'#c8ae83';ctx.fillRect(bx,by-14-(i%3)*7,14+(i%2)*6,18+(i%3)*7);ctx.fillStyle='#e1c899';ctx.fillRect(bx,by-16-(i%3)*7,14+(i%2)*6,3)}
  ctx.fillStyle='#9e8055';for(let i=0;i<5;i++){ctx.globalAlpha=.45;ctx.beginPath();ctx.ellipse(x+10+i*(w-16)/4,y+d+3,10,3,0,0,7);ctx.fill()}ctx.globalAlpha=1;
 }
 else if(type==='well'){
  ctx.fillStyle='rgba(40,28,14,.28)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.35,w*.62,d*.52,0,0,7);ctx.fill();
  ctx.fillStyle='#8e7a60';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.32,w*.5,d*.36,0,0,7);ctx.fill();ctx.fillStyle='#33291f';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.3,w*.33,d*.22,0,0,7);ctx.fill();
  ctx.strokeStyle='#5b4631';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+8,y+d*.25);ctx.lineTo(x+8,y-26);ctx.moveTo(x+w-8,y+d*.25);ctx.lineTo(x+w-8,y-26);ctx.stroke();poly(ctx,[[x-8,y-24],[x+w*.5,y-46],[x+w+8,y-24],[x+w*.5,y-14]],'#6f4c33');ctx.fillStyle='#b48b5e';ctx.fillRect(x+9,y-27,w-18,4);
  ctx.strokeStyle='#c9ad7e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x+w*.5,y-25);ctx.lineTo(x+w*.5,y+3);ctx.stroke();
 }
 else if(type==='pillar'||type==='column'){
  let ph=type==='pillar'?h:h*.7,px=x+w*.5,by=y+d*.55;
  ctx.fillStyle='rgba(40,28,14,.25)';ctx.beginPath();ctx.ellipse(px,by+5,w*.7,d*.34,0,0,7);ctx.fill();
  poly(ctx,[[px-11,by],[px-8,by-ph],[px+7,by-ph+5],[px+10,by]],'#a8916c');poly(ctx,[[px+7,by-ph+5],[px+13,by-ph+9],[px+16,by],[px+10,by]],'#6b5b47');
  if(type==='pillar'){poly(ctx,[[px-15,by-ph-2],[px+2,by-ph-13],[px+19,by-ph-2],[px+8,by-ph+5],[px-8,by-ph+5]],'#d0b789');ctx.fillStyle='#b49768';ctx.fillRect(px-14,by-ph+3,32,4);for(let i=0;i<3;i++){ctx.fillStyle='#75634b';ctx.fillRect(px-5,y+0,1.5,1.5)}}
  ctx.strokeStyle='#6d5c47';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px-5,by-ph+10);ctx.lineTo(px-2,by);ctx.stroke();
 }
 else if(type==='mountain'||type==='cliff'){
  let baseY=y+d,peakX=x+w*(.38+(seed%3)*.1),peakY=baseY-h,peak2X=x+w*.72,peak2Y=baseY-h*.68;
  poly(ctx,[[x-14,baseY],[peakX,peakY],[x+w*.55,baseY-h*.37],[x+w*.9,baseY+8]],'#8e6a52');
  poly(ctx,[[peakX,peakY],[peak2X,peak2Y],[x+w*.9,baseY+8],[x+w*.55,baseY-h*.37]],'#634a3e');
  poly(ctx,[[peakX,peakY],[x+w*.48,peakY+h*.12],[x+w*.53,peakY+h*.25],[peakX+w*.04,peakY+h*.13],[peakX+w*.13,peakY+h*.27],[x+w*.55,baseY-h*.37]],'#c69d6e');
  ctx.strokeStyle='rgba(237,202,146,.28)';ctx.lineWidth=1.2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(peakX+6+i*4,peakY+h*.25+i*h*.11);ctx.lineTo(peakX+18+i*8,peakY+h*.4+i*h*.08);ctx.stroke()}
  if(type==='mountain'){ctx.fillStyle='#f0e3cf';ctx.globalAlpha=.7;poly(ctx,[[peakX,peakY],[peakX-11,peakY+22],[peakX-2,peakY+18],[peakX+5,peakY+27],[peakX+14,peakY+18]],'#ead9c1');ctx.globalAlpha=1}
 }
 else if(type==='tent'){
  ctx.fillStyle='rgba(50,32,16,.25)';ctx.beginPath();ctx.ellipse(x+w*.52,y+d*.56,w*.64,d*.35,0,0,7);ctx.fill();
  poly(ctx,[[x-5,y+d*.55],[x+w*.46,y-6],[x+w+5,y+d*.55]],'#c2a276');poly(ctx,[[x+w*.46,y-6],[x+w+5,y+d*.55],[x+w*.56,y+d*.62],[x+w*.44,y+7]],'#846c4f');
  poly(ctx,[[x+w*.35,y+d*.6],[x+w*.46,y+16],[x+w*.58,y+d*.6]],'#4d3a2a');ctx.fillStyle='#d8bb8a';ctx.fillRect(x+w*.46-1.5,y-11,3,9);ctx.fillStyle=seed%3===0?'#7f3f2c':'#4f665b';ctx.beginPath();ctx.moveTo(x+w*.46,y-9);ctx.lineTo(x+w*.46+14,y-4+Math.sin(clock*3+seed)*2);ctx.lineTo(x+w*.46,y+1);ctx.fill();
 }
 else if(type==='fortwall'||type==='archivewall'){
  let wh=h*.72;ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+8,y+d-4,w,12);
  let rows=6,cols=Math.round(w/26);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){let bx=x+c*w/cols,by=y+d*.44-r*wh/rows;ctx.fillStyle=(r+c+seed)%4===0?'#6f6355':(r+c)%3===0?'#978772':'#82735f';ctx.fillRect(bx+1,by-wh/rows+1,w/cols-2,wh/rows-2)}
  poly(ctx,[[x,y-wh*.55],[x+w*.5,y-wh*.55-h*.14],[x+w,y-wh*.55]],'#9e8f79');ctx.fillStyle='#6d5f4e';for(let c=0;c<cols;c+=2)ctx.fillRect(x+c*w/cols+2,y-wh*.55-h*.09,w/cols-4,h*.07);
  if(type==='archivewall'){for(let i=0;i<5;i++){ctx.fillStyle='#d3b77d';ctx.fillRect(x+9+i*(w-20)/5,y+d*.44-wh*.52,5,wh*.32)}ctx.strokeStyle='#56493b';ctx.lineWidth=2;ctx.strokeRect(x+5,y+d*.44-wh*.58,w-10,wh*.52)}
  else {for(let i=0;i<3;i++){ctx.fillStyle='#2e2721';ctx.fillRect(x+w*(.22+i*.25),y+d*.44-wh*.36,5,14)}}
 }
 else if(type==='gate'){
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.5,w*.65,d*.45,0,0,7);ctx.fill();
  for(const gx of [x,x+w-34]){poly(ctx,[[gx,y+d*.6],[gx,y-h*.56],[gx+34,y-h*.56],[gx+34,y+d*.6]],'#85755f');poly(ctx,[[gx+34,y+d*.6],[gx+34,y-h*.56],[gx+47,y-h*.56-10],[gx+47,y+d*.47]],'#625647');for(let i=0;i<2;i++)ctx.fillRect(gx+3+i*16,y-h*.56-9,11,9);ctx.fillStyle='#b9a686';for(let i=0;i<3;i++)ctx.fillRect(gx+5+i*9,y-h*.44,4,9)}
  poly(ctx,[[x+8,y-h*.42],[x+w-8,y-h*.42],[x+w-8,y+d*.44],[x+8,y+d*.44]],'#6f6252');ctx.fillStyle='#2b2520';ctx.beginPath();ctx.moveTo(x+w*.31,y+d*.5);ctx.lineTo(x+w*.31,y-h*.15);ctx.quadraticCurveTo(x+w*.5,y-h*.46,x+w*.69,y-h*.15);ctx.lineTo(x+w*.69,y+d*.5);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#a59070';ctx.lineWidth=2;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(x+w*.35+i*10,y-h*.28);ctx.lineTo(x+w*.35+i*10,y+d*.5);ctx.stroke()}
  ctx.fillStyle='#b28e52';ctx.fillRect(x+w*.39,y-h*.44,8,48);ctx.fillStyle='#2a2119';ctx.beginPath();ctx.arc(x+w*.39+4,y-h*.44+26,4,0,7);ctx.fill();
 }
 else if(type==='ftower'){
  poly(ctx,[[x+6,y+d*.55],[x+6,y-h*.62],[x+w-6,y-h*.62],[x+w-6,y+d*.55]],'#897862');poly(ctx,[[x+w-6,y+d*.55],[x+w-6,y-h*.62],[x+w+12,y-h*.62-9],[x+w+12,y+d*.46]],'#605445');
  for(let i=0;i<4;i++){ctx.fillStyle='#9a8972';ctx.fillRect(x+1+i*w/4,y-h*.62-9,w/4-4,10)}
  poly(ctx,[[x+2,y-h*.62],[x+w-2,y-h*.62],[x+w*.5,y-h*.84],[x+2,y-h*.62]],'#756653');ctx.fillStyle='#c29c5d';ctx.fillRect(x+6,y-h*.76,22,16);ctx.fillStyle='#2b221a';ctx.beginPath();ctx.arc(x+17,y-h*.76+8,4,0,7);ctx.fill();
  ctx.fillStyle='#241d18';ctx.beginPath();ctx.moveTo(x+w*.5-4,y-h*.62);ctx.lineTo(x+w*.5-4,y-h*.36);ctx.arc(x+w*.5,y-h*.36,4,Math.PI,0,true);ctx.lineTo(x+w*.5+4,y-h*.62);ctx.fill();
  ctx.fillStyle='#d2bd92';for(let i=0;i<2;i++)ctx.fillRect(x+12+i*20,y-h*.36,4,8);
 }
 else if(type==='keep'){
  poly(ctx,[[x+10,y+d*.5],[x+10,y-h*.66],[x+w-10,y-h*.66],[x+w-10,y+d*.5]],'#877762');poly(ctx,[[x+w-10,y+d*.5],[x+w-10,y-h*.66],[x+w+30,y-h*.66-15],[x+w+30,y+d*.36]],'#5c5042');
  for(let i=0;i<6;i++){ctx.fillStyle='#998973';ctx.fillRect(x+6+i*w/6,y-h*.66-9,w/6-4,10)}
  poly(ctx,[[x+4,y-h*.66],[x+w-4,y-h*.66],[x+w*.5,y-h*.95],[x+4,y-h*.66]],'#6b5d4e');
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){let wx=x+24+c*(w-48)/3,wy=y-h*.56+r*h*.19;ctx.fillStyle='#2c2722';ctx.beginPath();ctx.roundRect(wx,wy,7,13,4);ctx.fill();ctx.fillStyle='#e2b25f';if((r+c)%2===0)ctx.fillRect(wx+2,wy+4,3,5)}
  ctx.fillStyle='#24201d';ctx.beginPath();ctx.moveTo(x+w*.5-13,y+d*.5);ctx.lineTo(x+w*.5-13,y-h*.13);ctx.quadraticCurveTo(x+w*.5,y-h*.37,x+w*.5+13,y-h*.13);ctx.lineTo(x+w*.5+13,y+d*.5);ctx.fill();
  ctx.fillStyle='#1c1a19';ctx.fillRect(x+w*.5-15,y-h*.34,5,64);ctx.fillRect(x+w*.5+10,y-h*.34,5,64);ctx.fillStyle='#bf9a5e';ctx.beginPath();ctx.arc(x+w*.5,y-h*.3,7,0,7);ctx.fill();ctx.fillStyle='#1d1a17';ctx.beginPath();ctx.arc(x+w*.5,y-h*.3,3.5,0,7);ctx.fill();
  ctx.fillStyle='#bb9558';for(const fx of [x+5,x+w*.53,x+w-9]){ctx.fillRect(fx,y-h*.98,2,42);ctx.beginPath();ctx.moveTo(fx+2,y-h*.98);ctx.lineTo(fx+22+Math.sin(clock*2+fx)*3,y-h*.96-Math.sin(clock*2.4+fx)*2);ctx.lineTo(fx+2,y-h*.88);ctx.fill()}
 }
 else if(type==='brazier'){
  ctx.fillStyle='rgba(255,169,68,.15)';ctx.beginPath();ctx.arc(x+w*.5,y-8,48+Math.sin(clock*5+x)*4,0,7);ctx.fill();
  ctx.fillStyle='#332e29';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.35,w*.32,d*.28,0,0,7);ctx.fill();poly(ctx,[[x+5,y+d*.25],[x+10,y-8],[x+w-10,y-8],[x+w-5,y+d*.25]],'#6d6253');ctx.fillStyle='#c28f4f';ctx.beginPath();ctx.ellipse(x+w*.5,y-8,w*.35,d*.22,0,0,7);ctx.fill();
  let f=Math.sin(clock*9+seed)*3;ctx.fillStyle='#f4b24f';ctx.beginPath();ctx.moveTo(x+9,y-9);ctx.quadraticCurveTo(x+w*.35,y-28-f,x+w*.5,y-40+f);ctx.quadraticCurveTo(x+w*.7,y-24,x+w-9,y-9);ctx.fill();ctx.fillStyle='#ffe2a0';ctx.beginPath();ctx.moveTo(x+15,y-10);ctx.quadraticCurveTo(x+w*.45,y-18,x+w*.5,y-27-f);ctx.quadraticCurveTo(x+w*.6,y-17,x+w-15,y-10);ctx.fill();
 }
 else if(type==='barrel'||type==='supply'||type==='crate'){
  if(type==='crate'){ctx.save();ctx.translate(x-w*.2,y+d*.2);ctx.scale(.8,.8);drawCrate(0,0,'#76502f');ctx.restore()}
  else if(type==='supply'){for(let i=0;i<3;i++){ctx.save();ctx.translate(x+i*15-w*.18,y+d*.24-i*4);ctx.scale(.72,.72);drawCrate(0,0,i===1?'#6c4a2f':'#8c633c');ctx.restore()}ctx.fillStyle='#4a3929';ctx.fillRect(x+2,y-6,46,5)}
  else{for(const [bx,by] of [[x+4,y+d*.15],[x+w*.54,y+d*.28]]){poly(ctx,[[bx,by-24],[bx+22,by-24],[bx+22,by],[bx,by]],'#806244');ctx.beginPath();ctx.ellipse(bx+11,by-24,11,5,0,0,7);ctx.fillStyle='#a48058';ctx.fill();ctx.strokeStyle='#3d3024';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx,by-12);ctx.lineTo(bx+22,by-12);ctx.stroke()}}
 }
 else if(type==='cavepillar'){
  let px=x+w*.5,by=y+d*.55,top=y-h;
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(px,by+5,w*.8,d*.4,0,0,7);ctx.fill();
  poly(ctx,[[px-w*.36,by],[x+2,top+h*.16],[px-4,top],[px+w*.32,top+10],[x+w-2,top+h*.3],[px+w*.42,by]],'#344448');poly(ctx,[[px,top],[px+w*.32,top+10],[x+w-2,top+h*.3],[px+w*.42,by],[px+w*.14,by],[px+w*.17,top+h*.35]],'#222d30');
  ctx.strokeStyle='rgba(104,168,157,.35)';ctx.lineWidth=1.2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(px-w*.2+i*9,top+h*.25+i*15);ctx.lineTo(px-w*.08+i*7,top+h*.42+i*14);ctx.stroke()}
  ctx.fillStyle='rgba(226,172,92,.5)';for(let i=0;i<3;i++)ctx.fillRect(px-w*.25+i*13,top+h*.2+i*18,2,2);
 }
 else if(type==='library'){
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.5,w*.66,d*.38,0,0,7);ctx.fill();
  poly(ctx,[[x+8,y+d*.45],[x+8,y-h*.52],[x+w-8,y-h*.52],[x+w-8,y+d*.45]],'#3a4648');poly(ctx,[[x+w-8,y+d*.45],[x+w-8,y-h*.52],[x+w+16,y-h*.52-9],[x+w+16,y+d*.34]],'#242e31');
  poly(ctx,[[x+2,y-h*.52],[x+w-4,y-h*.52],[x+w*.46,y-h*.86],[x+2,y-h*.52]],'#4f5d5f');
  for(let r=0;r<3;r++)for(let cx=0;cx<4;cx++){let sx=x+16+cx*(w-26)/4,sy=y-h*.46+r*h*.22;ctx.fillStyle='#1d2527';ctx.fillRect(sx,sy,(w-32)/4-4,h*.18);let cols=['#c8a45e','#8d5d45','#678a82','#d3c39d','#8d724f'];for(let k=0;k<4;k++){ctx.fillStyle=cols[(k+cx+r+seed)%5];ctx.fillRect(sx+2+k*3.2,sy+3,2,h*.13-(k%2)*3)}}
  ctx.fillStyle='#cc9f58';ctx.beginPath();ctx.arc(x+w*.46,y-h*.7,7,0,7);ctx.fill();ctx.fillStyle='rgba(240,184,86,.17)';ctx.beginPath();ctx.arc(x+w*.46,y-h*.7,30,0,7);ctx.fill();
 }
 else if(type==='vault'){
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.5,w*.68,d*.42,0,0,7);ctx.fill();
  poly(ctx,[[x+6,y+d*.5],[x+6,y-h*.58],[x+w-6,y-h*.58],[x+w-6,y+d*.5]],'#4a5251');poly(ctx,[[x+w-6,y+d*.5],[x+w-6,y-h*.58],[x+w+22,y-h*.58-12],[x+w+22,y+d*.42]],'#2d3535');
  poly(ctx,[[x+2,y-h*.58],[x+w-2,y-h*.58],[x+w*.5,y-h*.8],[x+2,y-h*.58]],'#63706c');
  let cx=x+w*.5,cy=y-h*.19;ctx.fillStyle='#2a3233';ctx.beginPath();ctx.arc(cx,cy,h*.38,0,7);ctx.fill();ctx.strokeStyle='#c39a5b';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#71807d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,h*.27,0,7);ctx.stroke();
  for(let i=0;i<7;i++){let a=i/7*Math.PI*2+clock*.12;ctx.fillStyle=i<state.clues? '#e9c279':'#4e5d5d';ctx.beginPath();ctx.arc(cx+Math.cos(a)*h*.18,cy+Math.sin(a)*h*.18,5,0,7);ctx.fill();ctx.strokeStyle='#b08d57';ctx.lineWidth=1;ctx.stroke()}
  ctx.fillStyle='#d6b274';ctx.beginPath();ctx.arc(cx,cy,7,0,7);ctx.fill();
 }
 else if(type==='stair'){
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.42,w*.62,d*.42,0,0,7);ctx.fill();
  poly(ctx,[[x+4,y+d*.44],[x+w*.26,y+d*.12],[x+w-4,y+d*.12],[x+w-4,y+d*.44]],'#4d595a');
  for(let i=0;i<7;i++){let t=i/7;poly(ctx,[[x+8+t*w*.12,y+d*.42-t*d*.25],[x+w-8-t*w*.1,y+d*.42-t*d*.25],[x+w-12-t*w*.1,y+d*.42-t*d*.25-7],[x+12+t*w*.12,y+d*.42-t*d*.25-7]],i%2?'#8c8e83':'#6f7a76')}
  ctx.fillStyle='rgba(230,177,92,'+ (0.16+Math.sin(clock*2)*.04) +')';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.26,w*.29,d*.2,0,0,7);ctx.fill();
  poly(ctx,[[x,y+d*.36],[x+2,y-h*.5],[x+w*.18,y-h*.55],[x+w*.2,y+d*.32]],'#2f3b3d');poly(ctx,[[x+w-2,y+d*.36],[x+w-2,y-h*.5],[x+w*.82,y-h*.55],[x+w*.8,y+d*.32]],'#2f3b3d');
 }
 else if(type==='altar'){
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x+w*.5,y+d*.48,w*.6,d*.4,0,0,7);ctx.fill();
  poly(ctx,[[x+8,y+d*.22],[x+w-8,y+d*.22],[x+w-2,y+d*.42],[x+2,y+d*.42]],'#626d69');poly(ctx,[[x+8,y+d*.22],[x+w-8,y+d*.22],[x+w-8,y-12],[x+8,y-12]],'#89918a');poly(ctx,[[x+8,y-12],[x+w-8,y-12],[x+w-16,y-22],[x+14,y-22]],'#a9afa2');
  ctx.fillStyle='rgba(231,178,86,'+(0.22+Math.sin(clock*2.3)*.07)+')';ctx.beginPath();ctx.arc(x+w*.5,y-28,24,0,7);ctx.fill();poly(ctx,[[x+w*.5-7,y-22],[x+w*.5,y-46],[x+w*.5+7,y-22]],'#e4bd75');poly(ctx,[[x+w*.5-7,y-22],[x+w*.5,y-46],[x+w*.5,y-20]],'#f6dca6');
 }
 else if(type==='cavewall'){
  let by=y+d*.55,tx=x+w*.5;poly(ctx,[[x,by],[x+w*.18,y-h*.5],[tx,y-h],[x+w*.86,y-h*.42],[x+w,by]],'#29383c');poly(ctx,[[tx,y-h],[x+w*.86,y-h*.42],[x+w,by],[x+w*.56,by],[x+w*.55,y-h*.38]],'#182428');
  ctx.strokeStyle='rgba(113,175,164,.26)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(tx-10,y-h*.6);ctx.lineTo(tx-24,by-12);ctx.stroke();
 }
 else if(type==='campfire'){
  ctx.fillStyle='rgba(246,159,65,.2)';ctx.beginPath();ctx.arc(x+w*.5,y-6,38,0,7);ctx.fill();ctx.fillStyle='#eab05a';ctx.beginPath();ctx.moveTo(x+8,y-2);ctx.quadraticCurveTo(x+w*.42,y-24-Math.sin(clock*8)*3,x+w*.5,y-28);ctx.quadraticCurveTo(x+w*.66,y-15,x+w-6,y-2);ctx.fill();ctx.strokeStyle='#4e3627';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+w-2,y-1);ctx.moveTo(x+8,y-2);ctx.lineTo(x+w-8,y+2);ctx.stroke();
 }
 ctx.restore();return true;
}

function drawSpecialGround(name){
 if(name==='desert'){
  const g=ctx.createLinearGradient(-200,-200,1100,900);g.addColorStop(0,'#d3a66c');g.addColorStop(.38,'#c8965f');g.addColorStop(.72,'#b98655');g.addColorStop(1,'#9c7348');ctx.fillStyle=g;ctx.fillRect(-600,-500,2600,1900);
  // rolling dunes · broad bands of light and long soft shadow
  for(let i=0;i<9;i++){let dy=70+i*96;ctx.fillStyle=i%2?'rgba(244,204,142,.12)':'rgba(104,70,40,.13)';ctx.beginPath();ctx.moveTo(-500,dy);ctx.bezierCurveTo(-100,dy-58,180,dy+40,520,dy-14);ctx.bezierCurveTo(780,dy-48,1020,dy+28,1420,dy-26);ctx.lineTo(1420,dy+62);ctx.bezierCurveTo(1020,dy+104,760,dy+24,520,dy+68);ctx.bezierCurveTo(180,dy+116,-100,dy+26,-500,dy+80);ctx.closePath();ctx.fill()}
  // wind-made sand ripples
  for(let i=0;i<44;i++){let x=30+rng(i+21)*1160,y=60+rng(i+121)*760,len=28+rng(i+9)*44;ctx.strokeStyle=i%3===0?'rgba(247,221,171,.32)':'rgba(104,71,40,.22)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-5-Math.sin(i)*3,x+len,y+1);ctx.quadraticCurveTo(x+len*.55,y+6,x+len*.9,y+5);ctx.stroke()}
  // scattered stones and scrub
  for(let i=0;i<180;i++){let x=rng(i+81)*1220,y=rng(i+181)*840;let r=rng(i+281);if(r>.66){ctx.fillStyle=r>.9?'#8a6847':'#6f7a4a';ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(x,y,3+rng(i)*5,1.8+rng(i+2)*2,rng(i+4)*2,0,7);ctx.fill();ctx.globalAlpha=1}}
  // caravan trail winding from the village to the mountain pass
  ctx.lineCap='round';ctx.strokeStyle='rgba(138,101,62,.5)';ctx.lineWidth=44;ctx.beginPath();ctx.moveTo(290,840);ctx.bezierCurveTo(320,700,230,560,310,470);ctx.bezierCurveTo(380,390,520,480,600,440);ctx.bezierCurveTo(690,398,720,350,850,336);ctx.bezierCurveTo(940,326,960,260,1030,215);ctx.stroke();
  ctx.strokeStyle='#d8b07c';ctx.lineWidth=30;ctx.beginPath();ctx.moveTo(290,840);ctx.bezierCurveTo(320,700,230,560,310,470);ctx.bezierCurveTo(380,390,520,480,600,440);ctx.bezierCurveTo(690,398,720,350,850,336);ctx.bezierCurveTo(940,326,960,260,1030,215);ctx.stroke();
  ctx.strokeStyle='rgba(125,90,55,.5)';ctx.lineWidth=2.2;ctx.setLineDash([9,13]);ctx.beginPath();ctx.moveTo(302,840);ctx.bezierCurveTo(334,700,242,562,322,474);ctx.bezierCurveTo(390,396,524,486,604,446);ctx.bezierCurveTo(692,404,722,358,852,343);ctx.bezierCurveTo(940,332,966,268,1036,222);ctx.stroke();ctx.beginPath();ctx.moveTo(278,840);ctx.bezierCurveTo(308,700,218,558,298,466);ctx.bezierCurveTo(370,384,516,474,596,434);ctx.bezierCurveTo(688,392,718,344,848,329);ctx.bezierCurveTo(938,320,954,254,1024,208);ctx.stroke();ctx.setLineDash([]);
  // abandoned village square
  ctx.fillStyle='rgba(155,121,80,.4)';ctx.beginPath();ctx.ellipse(338,300,96,60,0,0,7);ctx.fill();ctx.strokeStyle='rgba(224,189,138,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(338,300,74,45,0,0,7);ctx.stroke();
  // oasis with reeds, palms and cool reflection
  ctx.fillStyle='rgba(42,57,42,.22)';ctx.beginPath();ctx.ellipse(754,607,146,88,0,0,7);ctx.fill();const wg=ctx.createRadialGradient(730,592,6,752,606,116);wg.addColorStop(0,'#7cc0b0');wg.addColorStop(.55,'#3f837f');wg.addColorStop(1,'#28585a');ctx.fillStyle=wg;ctx.beginPath();ctx.ellipse(750,604,104,58,0,0,7);ctx.fill();for(let i=0;i<9;i++){ctx.strokeStyle='rgba(219,241,224,.36)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(680+i*18+Math.sin(clock+i)*6,586+i%4*9);ctx.bezierCurveTo(706+i*15,584+i%4*9,720+i*14,595+i%4*9,748+i*14,591+i%4*9);ctx.stroke()}
  for(const [rx,ry] of [[660,596],[680,614],[828,590],[848,616],[704,658],[786,662],[834,632]]){ctx.strokeStyle='#5f6d3f';ctx.lineWidth=1.4;for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(rx+k*3,ry+6);ctx.quadraticCurveTo(rx+k*3-4+k*2,ry-8,rx+k*3-6+k*4,ry-20);ctx.stroke()}}
  for(const [px,py,s] of [[662,642,1],[788,680,.9],[838,620,1.1],[686,552,.85],[878,566,.8],[632,586,.78]]){ctx.strokeStyle='#5b4a32';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px-4,py-30,px+2,py-54*s);ctx.stroke();ctx.fillStyle='#3d5737';for(let k=0;k<7;k++){let a=-.65+k*.235;ctx.beginPath();ctx.ellipse(px+2+Math.cos(a)*22,py-56*s+Math.sin(a)*6,24,5.2,a*.62,0,7);ctx.fill()}ctx.fillStyle='#6f542f';ctx.beginPath();ctx.arc(px+2,py-52*s+5,3,0,7);ctx.fill()}
  // green farm strips beside the village track
  for(let i=0;i<6;i++){ctx.fillStyle=i%2?'rgba(112,122,68,.52)':'rgba(142,139,74,.46)';ctx.beginPath();ctx.ellipse(208+i*14,566+i*22,72,13,-.28,0,7);ctx.fill();ctx.strokeStyle='rgba(66,76,42,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(150+i*14,576+i*22);ctx.lineTo(262+i*14,544+i*22);ctx.stroke()}
  ctx.fillStyle='rgba(255,233,192,.06)';ctx.fillRect(-200,-200,1600,1200);
 }
 else if(name==='fortress'){
  const g=ctx.createLinearGradient(0,0,1100,900);g.addColorStop(0,'#8e8371');g.addColorStop(.5,'#776d5f');g.addColorStop(1,'#5e564b');ctx.fillStyle=g;ctx.fillRect(-600,-500,2600,1900);
  for(let r=0;r<19;r++)for(let c=0;c<24;c++){let x=-70+c*52+(r%2)*26,y=-40+r*42;ctx.fillStyle=(r*3+c*5)%7===0?'rgba(205,186,151,.10)':(r+c)%2?'rgba(24,20,17,.12)':'rgba(25,21,18,.03)';ctx.fillRect(x+1,y+1,50,40);ctx.strokeStyle='rgba(24,21,18,.34)';ctx.lineWidth=1;ctx.strokeRect(x,y,52,42);if((r*c+3)%11===0){ctx.fillStyle='rgba(213,195,160,.14)';ctx.fillRect(x+4,y+4,20,2)}}
  // the old processional way from the gate to the keep
  ctx.fillStyle='rgba(47,38,29,.25)';ctx.beginPath();ctx.moveTo(536,900);ctx.lineTo(676,900);ctx.lineTo(654,664);ctx.lineTo(560,664);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(190,168,132,.44)';ctx.beginPath();ctx.moveTo(550,900);ctx.lineTo(662,900);ctx.lineTo(644,676);ctx.lineTo(570,676);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(70,55,38,.4)';ctx.lineWidth=2;ctx.setLineDash([12,9]);ctx.beginPath();ctx.moveTo(606,900);ctx.lineTo(606,680);ctx.stroke();ctx.setLineDash([]);
  // courtyard ring and the seven-pointed star of the Keepers
  ctx.strokeStyle='rgba(46,37,27,.4)';ctx.lineWidth=15;ctx.beginPath();ctx.ellipse(610,472,244,150,0,0,7);ctx.stroke();ctx.strokeStyle='rgba(206,180,132,.5)';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(610,472,244,150,0,0,7);ctx.stroke();
  ctx.strokeStyle='rgba(222,197,150,.32)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(610,472,236,144,0,0,7);ctx.stroke();
  ctx.save();ctx.translate(610,470);ctx.scale(1,.56);ctx.strokeStyle='rgba(224,197,148,.4)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,128,0,7);ctx.stroke();ctx.beginPath();ctx.arc(0,0,92,0,7);ctx.stroke();for(let k=0;k<7;k++){let a=k/7*Math.PI*2-Math.PI/2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*120,Math.sin(a)*120);ctx.stroke();ctx.beginPath();ctx.arc(Math.cos(a)*120,Math.sin(a)*120,10,0,7);ctx.fillStyle='rgba(224,178,96,.5)';ctx.fill()}ctx.restore();
  for(let i=0;i<26;i++){let x=rng(i+91)*1000+60,y=rng(i+111)*640+140;ctx.fillStyle='rgba(28,24,20,.24)';ctx.beginPath();ctx.ellipse(x,y,4+rng(i)*8,2+rng(i+8)*3,rng(i)*3,0,7);ctx.fill()}
  // wind-blown sand gathering at the edges
  ctx.fillStyle='rgba(198,162,110,.16)';ctx.beginPath();ctx.ellipse(260,700,190,70,-.3,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(920,210,180,58,.18,0,7);ctx.fill();
 }
 else if(name==='underground'){
  const g=ctx.createRadialGradient(560,430,50,610,470,860);g.addColorStop(0,'#345156');g.addColorStop(.36,'#233c42');g.addColorStop(.72,'#16292f');g.addColorStop(1,'#0c1a20');ctx.fillStyle=g;ctx.fillRect(-600,-500,2600,1900);
  for(let r=0;r<18;r++)for(let c=0;c<24;c++){let x=-70+c*54+(r%2)*27,y=-50+r*46;ctx.fillStyle=(r+c)%3===0?'rgba(120,165,160,.045)':'rgba(0,0,0,.05)';ctx.beginPath();ctx.moveTo(x,y+43);ctx.lineTo(x+51,y+43);ctx.lineTo(x+51,y);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(126,172,168,.14)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+51,y+43);ctx.lineTo(x,y+43);ctx.closePath();ctx.moveTo(x+51,y);ctx.lineTo(x+51,y+43);ctx.stroke();if((r*c+7)%9===0){ctx.fillStyle='rgba(232,182,98,.2)';ctx.fillRect(x+12,y+20,3,3)}}
  // mosaic of the old city around the stair
  ctx.save();ctx.translate(238,700);ctx.scale(1,.56);ctx.strokeStyle='rgba(227,190,124,.30)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,96,0,7);ctx.stroke();ctx.strokeStyle='rgba(104,190,186,.30)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,66,0,7);ctx.stroke();for(let k=0;k<8;k++){let a=k/8*Math.PI*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*42,Math.sin(a)*42);ctx.lineTo(Math.cos(a)*92,Math.sin(a)*92);ctx.stroke()}ctx.restore();
  // underground river crossing the city · self-luminous, impossibly clear
  const wg=ctx.createLinearGradient(0,520,0,720);wg.addColorStop(0,'rgba(36,92,108,.92)');wg.addColorStop(.5,'rgba(30,82,98,.95)');wg.addColorStop(1,'rgba(20,58,74,.92)');ctx.fillStyle=wg;ctx.beginPath();ctx.moveTo(-200,560);ctx.bezierCurveTo(180,470,380,640,610,575);ctx.bezierCurveTo(820,515,1010,620,1400,520);ctx.lineTo(1400,640);ctx.bezierCurveTo(1010,740,820,630,610,690);ctx.bezierCurveTo(390,750,180,590,-200,680);ctx.closePath();ctx.fill();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(112,206,206,.3)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-200,562);ctx.bezierCurveTo(180,472,380,642,610,577);ctx.bezierCurveTo(820,517,1010,622,1400,522);ctx.stroke();ctx.restore();
  for(let i=0;i<22;i++){let x=50+i*58,y=608+Math.sin(i*.9)*38;ctx.strokeStyle='rgba(158,224,224,'+(.18+((i%3)*.07))+')';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+14,y+6+Math.sin(clock*1.5+i)*2,x+33,y-1);ctx.stroke()}
  // glowing pools of lamplight on the stone floor
  for(const [lx,ly,r] of [[552,574,82],[702,478,80],[290,390,76],[872,636,80],[332,700,110],[832,318,80],[606,342,76],[486,270,68]]){const lg=ctx.createRadialGradient(lx,ly,2,lx,ly,r);lg.addColorStop(0,'rgba(255,187,96,.28)');lg.addColorStop(.45,'rgba(237,154,72,.09)');lg.addColorStop(1,'rgba(237,154,72,0)');ctx.fillStyle=lg;ctx.beginPath();ctx.ellipse(lx,ly,r,r*.6,0,0,7);ctx.fill()}
  // luminous crystals and mushrooms
  for(const [kx,ky,cc] of [[182,752,'#7fd8d0'],[302,722,'#8fe0d3'],[120,612,'#e8b06a'],[345,662,'#7fd8d0'],[145,540,'#e8b06a'],[908,700,'#7fd8d0'],[84,438,'#8fe0d3'],[1030,598,'#e8b06a'],[440,616,'#7fd8d0'],[820,430,'#8fe0d3']]){ctx.save();ctx.globalAlpha=.3+Math.sin(clock*1.8+kx)*.1;ctx.fillStyle=cc;ctx.beginPath();ctx.arc(kx,ky,15,0,7);ctx.fill();ctx.globalAlpha=.9;poly(ctx,[[kx-4,ky+4],[kx,ky-13],[kx+4,ky+4]],cc);poly(ctx,[[kx+7,ky+5],[kx+11,ky-5],[kx+13,ky+5]],cc);ctx.fillStyle='#fff6dc';ctx.beginPath();ctx.arc(kx,ky-6,1.7,0,7);ctx.fill();ctx.restore()}
  // golden motes & cyan lichen along floor edges
  for(let i=0;i<120;i++){let x=rng(i+301)*1180+20,y=rng(i+501)*840+10;ctx.fillStyle=i%3===0?'rgba(240,192,104,.34)':'rgba(108,186,182,.25)';ctx.fillRect(x,y,2,2)}
  ctx.fillStyle='rgba(255,208,140,.03)';ctx.fillRect(-200,-200,1600,1200);
 }
}

function drawObjectiveMarker(){
 const o=getObjectivePoint();if(!o)return;
 let{x,y}=o,pulse=1+Math.sin(clock*3.2)*.16;ctx.save();
 // light shaft
 const lg=ctx.createLinearGradient(x,y-95,x,y+4);lg.addColorStop(0,'rgba(239,200,124,0)');lg.addColorStop(1,'rgba(239,200,124,.27)');poly(ctx,[[x-14,y],[x+14,y],[x+4,y-100],[x-4,y-100]],lg);
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){ctx.strokeStyle='rgba(235,192,110,'+(.7-i*.18)+')';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,y+2,14*pulse+i*8,7*pulse+i*4,0,0,Math.PI*2);ctx.stroke()}
 ctx.globalCompositeOperation='source-over';
 const by=y-34+Math.sin(clock*2.6)*4;poly(ctx,[[x,by-11],[x+8,by],[x,by+11],[x-8,by]],'#e9c37f','#fff1c9',1.2);poly(ctx,[[x,by-4],[x+3,by],[x,by+4],[x-3,by]],'#fff4d4');
 ctx.fillStyle='rgba(26,20,14,.78)';ctx.font='600 10px Manrope, sans-serif';let label=o.label||'OBJECTIVE',tw=ctx.measureText(label).width;ctx.fillRect(x-tw/2-9,by-43,tw+18,21);ctx.fillStyle='#efd49c';ctx.textAlign='center';ctx.fillText(label,x,by-29);ctx.restore();
}
function drawRelicGlint(r){const bob=Math.sin(clock*3+r.x)*2;ctx.save();ctx.globalAlpha=.75+Math.sin(clock*4+r.x)*.2;ctx.fillStyle='rgba(235,195,115,.2)';ctx.beginPath();ctx.arc(r.x,r.y-8,15,0,7);ctx.fill();poly(ctx,[[r.x,r.y-15+bob],[r.x+5,r.y-8+bob],[r.x,r.y-1+bob],[r.x-5,r.y-8+bob]],'#dbbe86');ctx.fillStyle='#fff2d0';ctx.beginPath();ctx.arc(r.x,r.y-8+bob,2,0,7);ctx.fill();ctx.restore()}
function drawAtmosphereParticles(){
 if(region==='desert'){
  for(let i=0;i<46;i++){let x=((i*173+clock*(90+i*2))%1480)-80,y=((i*89)%900)-20+Math.sin(clock*.7+i)*18;ctx.strokeStyle='rgba(244,214,164,'+(.08+rng(i)*.14)+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-15-rng(i)*27,y+3);ctx.stroke()}
 }else if(region==='underground'){
  for(let i=0;i<38;i++){let x=((i*197+clock*4)%1220),y=((i*131+Math.sin(clock*.7+i)*24)%860);ctx.fillStyle=i%3===0?'rgba(125,206,194,.55)':'rgba(241,192,101,.42)';ctx.globalAlpha=.35+Math.sin(clock*2+i)*.25;ctx.beginPath();ctx.arc(x,y,1.5+((i%3)*.6),0,7);ctx.fill()}ctx.globalAlpha=1;
 }else if(region==='fortress'){
  for(let i=0;i<30;i++){let x=((i*211+clock*12)%1300),y=((i*97+clock*3)%900);ctx.fillStyle='rgba(227,213,187,.23)';ctx.fillRect(x,y,2,2)}
 }else{
  for(let i=0;i<32;i++){let x=((i*137+clock*5)%world.w),y=((i*89+Math.sin(clock+i)*10)%world.h);ctx.fillStyle='#f2dba8';ctx.globalAlpha=.09+rng(i)*.1;ctx.fillRect(x,y,1.5,1.5)}ctx.globalAlpha=1;
 }
 for(let i=0;i<8;i++){let x=(180+i*141+Math.sin(clock*.22+i*2.3)*46)%1240,y=120+(i*61%190)+Math.sin(clock*.7+i)*8;ctx.strokeStyle='rgba(26,21,18,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-6,y-2+Math.sin(clock*6+i)*2);ctx.quadraticCurveTo(x-2,y-4,x,y);ctx.quadraticCurveTo(x+3,y-4,x+7,y-2);ctx.stroke()}
}
function drawBackActors(){}
function projectToScreen(wx,wy){const scale=Math.min(1.34,Math.max(.82,Math.min(W/960,H/640)*1.14));let sx=(wx-wy)*.72,sy=(wx+wy)*.36;return{x:W/2+(sx-(state.x-state.y)*.72)*scale,y:H*.48+(sy-(state.x+state.y)*.36)*scale}}
function applyLighting(){
 const t=timeOfDay,phase=getPhase();
 ctx.setTransform(1,0,0,1,0,0);
 if(region==='underground'){
  ctx.fillStyle='rgba(5,12,18,.12)';ctx.fillRect(0,0,W,H);const p=projectToScreen(state.x,state.y);const g=ctx.createRadialGradient(p.x,p.y,20,p.x,p.y,Math.max(W,H)*.54);g.addColorStop(0,'rgba(255,199,116,.25)');g.addColorStop(.36,'rgba(66,140,142,.09)');g.addColorStop(1,'rgba(0,0,0,.24)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const top=ctx.createLinearGradient(0,0,0,H);top.addColorStop(0,'rgba(4,9,16,.3)');top.addColorStop(.36,'transparent');top.addColorStop(1,'rgba(2,6,10,.3)');ctx.fillStyle=top;ctx.fillRect(0,0,W,H);return;
 }
 let dusk=phase==='dusk'||phase==='night'||phase==='dawn'||phase==='golden';
 if(phase==='night'){ctx.fillStyle='rgba(8,15,37,.50)';ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(37,54,104,.18)';ctx.fillRect(0,0,W,H);const p=projectToScreen(state.x,state.y);const g=ctx.createRadialGradient(p.x,p.y,10,p.x,p.y,320);g.addColorStop(0,'rgba(255,184,92,.22)');g.addColorStop(1,'rgba(255,184,92,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else if(phase==='golden'){ctx.fillStyle='rgba(247,165,87,.08)';ctx.fillRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,W*.7,H);g.addColorStop(0,'rgba(94,54,32,.25)');g.addColorStop(.5,'rgba(230,147,65,.05)');g.addColorStop(1,'rgba(26,20,38,.25)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else if(phase==='dusk'){ctx.fillStyle='rgba(56,31,52,.11)';ctx.fillRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(23,17,40,.26)');g.addColorStop(.45,'rgba(220,130,78,.05)');g.addColorStop(1,'rgba(14,13,24,.2)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else if(phase==='dawn'){ctx.fillStyle='rgba(255,190,130,.06)';ctx.fillRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'rgba(77,89,135,.25)');g.addColorStop(.5,'rgba(243,166,111,.05)');g.addColorStop(1,'rgba(45,42,65,.16)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else{ctx.fillStyle='rgba(255,223,170,.035)';ctx.fillRect(0,0,W,H)}
 if(phase==='golden'||phase==='dusk'||phase==='dawn'||phase==='night'){const sunSide=phase==='dawn'?0:1;const g=ctx.createRadialGradient(sunSide?W*.86:W*.14,H*.24,10,sunSide?W*.86:W*.14,H*.24,Math.max(W,H)*.62);g.addColorStop(0,phase==='night'?'rgba(173,197,239,.15)':'rgba(255,184,102,.14)');g.addColorStop(.45,phase==='night'?'rgba(100,130,200,.05)':'rgba(233,124,66,.045)');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 if(region==='desert'){ctx.fillStyle='rgba(203,148,84,.065)';ctx.fillRect(0,0,W,H);if(weatherOverride==='sandstorm'){const g=ctx.createLinearGradient(W,0,0,H);g.addColorStop(0,'rgba(191,132,62,.22)');g.addColorStop(.5,'rgba(216,161,88,.06)');g.addColorStop(1,'rgba(82,54,32,.16)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}}
 if(region==='fortress'){ctx.fillStyle='rgba(36,41,49,.12)';ctx.fillRect(0,0,W,H)}
 if(weatherOverride==='storm'){ctx.fillStyle='rgba(38,47,58,.10)';ctx.fillRect(0,0,W,H)}
}
function drawSpecialWorld(){
 const scale=Math.min(1.34,Math.max(.82,Math.min(W/960,H/640)*1.14));worldTransform(ctx,scale);drawSpecialGround(region);
 const list=[];for(const b of buildings)list.push({d:b.x+b.y+depthOf(b),draw:()=>drawBuilding(b)});
 (regionNpcs[region]||[]).forEach(n=>list.push({d:n.x+n.y,draw:()=>drawHuman(n.x,n.y,n.kind,n.color)}));
 list.push({d:state.x+state.y,draw:()=>{if(state.horse&&region==='desert')drawHorse(state.x-24,state.y+12);drawHuman(state.x,state.y,'player','#302b27',true)}});
 list.sort((a,b)=>a.d-b.d);for(const it of list)it.draw();
 drawRelicsForRegion();drawObjectiveMarker();drawSideMarker();drawAtmosphereParticles();ctx.setTransform(1,0,0,1,0,0);applyLighting();
}
function depthOf(b){return b.type==='fortwall'||b.type==='archivewall'?b.d*.25:0}
function drawRelicsForRegion(){for(const r of relicDefs)if(r.region===region&&!r.found)drawRelicGlint(r)}
function drawWorld(){if(region==='city')drawCityWorld();else drawSpecialWorld()}

// ───────────────────────────────────────────────────────────────────────────
//  STORY · seven chapters, thirty story missions, fifty side quests
// ───────────────────────────────────────────────────────────────────────────
let timeOfDay=18.7,weatherOverride='',trackedSide=-1;
const CHAPTERS=[
 {roman:'I',title:'THE NIGHT OF SHADOWS',overline:'CHAPTER I · BAGHDAD, 1258',line:'When the lamps go dark, the truth begins.',region:'city',spawn:{x:450,y:475},time:18.7,weather:'',regionLabel:'THE OLD CITY'},
 {roman:'II',title:'THE LOST SECRET',overline:'CHAPTER II · THE OLD CITY',line:'Every wall keeps a secret. Some are buried alive.',region:'city',spawn:{x:700,y:505},time:19.8,weather:'',regionLabel:'THE OLD CITY'},
 {roman:'III',title:'THE DESERT JOURNEY',overline:'CHAPTER III · BEYOND THE WALLS',line:'The sand remembers every footprint.',region:'desert',spawn:{x:300,y:450},time:17.5,weather:'sandstorm',regionLabel:'THE WESTERN DESERT'},
 {roman:'IV',title:'THE FORGOTTEN FORTRESS',overline:'CHAPTER IV · THE EASTERN HILLS',line:'What was abandoned was never empty.',region:'fortress',spawn:{x:606,y:740},time:17.3,weather:'',regionLabel:'THE FORGOTTEN FORTRESS'},
 {roman:'V',title:'BETRAYAL',overline:'CHAPTER V · BACK IN BAGHDAD',line:'A trusted voice can cut deeper than steel.',region:'city',spawn:{x:540,y:520},time:19.7,weather:'',regionLabel:'THE OLD CITY'},
 {roman:'VI',title:'THE UNDERGROUND CITY',overline:'CHAPTER VI · BENEATH BAGHDAD',line:'A river under the river. A city under the city.',region:'underground',spawn:{x:256,y:758},time:22,weather:'',regionLabel:'THE CITY BELOW'},
 {roman:'VII',title:'THE FINAL SHADOW',overline:'CHAPTER VII · THE LAST NIGHT',line:'Every shadow ends where a light is chosen.',region:'city',spawn:{x:460,y:510},time:19.6,weather:'',regionLabel:'THE OLD CITY'}
];
const CHAPTER_RANGES=[[0,1],[2,4],[5,8],[9,11],[12,13],[14,18],[19,29]];
function chapterOfMission(i){for(let c=0;c<CHAPTER_RANGES.length;c++)if(i<=CHAPTER_RANGES[c][1])return c;return 6}
const MISSION_DEFS=[
 {title:'A Letter in the Dust',region:'city',x:475,y:495,label:"FATHER’S LETTER",desc:'Find the old letter in the courtyard.',xp:60,speaker:"FATHER’S LETTER",dialogue:"“The truth is hidden beneath Baghdad.” The ink is your father’s hand. Beneath the words, a seal: a crescent holding seven stars. Your hands are shaking.",clue:true},
 {title:'The Scholar of Bab al-Talism',region:'city',x:785,y:365,label:'SPEAK WITH HAKIM',desc:'Hakim keeps the old histories. Ask him about the seal.',xp:80,speaker:'HAKIM',dialogue:'You have your father’s eyes — and his burden. The Black Veil has returned to Baghdad. They seek the Seal of the Two Rivers, an artifact your family swore to guard. Come to the market when you are ready.',clue:true},
 {title:'Ink Beneath the Market',region:'city',x:920,y:492,label:'SEARCH THE MARKET STALL',desc:'Search the marked stall in the bazaar.',xp:80,speaker:'THE BAZAAR',dialogue:'Behind a bolt of blue silk you find a black wax seal: a veiled face pressed into wax. A note beneath it reads, “The seventh stone is silent.”',clue:true},
 {title:'A Name in the Ledger',region:'city',x:975,y:618,label:'TAKE THE CIPHER LEDGER',desc:'Recover the merchant’s cipher ledger beside the eastern tower.',xp:90,speaker:'THE LEDGER',dialogue:'Page after page of names, gifts and quiet debts. Half the city seems to owe something to someone who signs only with a black veil.',clue:true},
 {title:'The Road Beyond the Walls',region:'city',x:1085,y:662,label:'SPEAK WITH LAYLA',desc:'Meet Layla beside the eastern bridge.',xp:100,speaker:'LAYLA',dialogue:'The desert keeps what the city forgets. I know the road to the old fortress — and I owe your father a debt. Find me beyond the eastern gate.',clue:true},
 {title:'Whispers in the Sand',region:'desert',x:335,y:300,label:'INSPECT THE ABANDONED VILLAGE',desc:'Follow the old caravan trail into the abandoned village.',xp:90,speaker:'THE ABANDONED VILLAGE',dialogue:'Doors hang open. Meals sit unfinished beneath a skin of dust. Whoever lived here left in a single night — and in a single direction.',clue:false},
 {title:'The Waterless Well',region:'desert',x:424,y:434,label:'SEARCH THE WELL',desc:'Something has been hidden at the bottom of the dry well.',xp:100,speaker:'THE WELL',dialogue:'Your fingers close around oilcloth. Inside: a charred map and a child’s wooden horse. On the reverse, in your father’s hand — “Tariq, forgive me.”',clue:true},
 {title:'A Map of Ash',region:'desert',x:620,y:332,label:'GATHER THE ASH MAP',desc:'Recover the map fragments from the ancient ruins.',xp:110,speaker:'THE RUINS',dialogue:'Three burnt fragments fit together beneath your fingers. A fortress in the eastern hills; a hidden stair beneath the city; and a final mark: “What the river remembers, the fire cannot take.”',clue:true},
 {title:'The Mountain Pass',region:'desert',x:1015,y:230,label:'CLIMB THE PASS',desc:'Climb the high pass beyond the mountains.',xp:110,speaker:'THE HIGH PASS',dialogue:'You climb until the desert becomes a pale sheet below you. In the distance, black smoke rises from a fortress that should have been abandoned centuries ago.',clue:false},
 {title:'The Forgotten Fortress',region:'fortress',x:606,y:704,label:'ENTER THE FORTRESS',desc:'Enter the abandoned fortress through the old gate.',xp:100,speaker:'THE GATEHOUSE',dialogue:'The gate stands open, but the dust on the threshold has been disturbed. Fresh boot prints lead inward. You loosen your blade and step through.',clue:false},
 {title:'The Keeper’s Seal',region:'fortress',x:610,y:436,label:'ALIGN THE FOUR STARS',desc:'Solve the star lock in the fortress courtyard.',xp:130,speaker:'THE KEEPER’S SEAL',dialogue:'Four bronze stars turn beneath your palm. When they align, the stone floor sighs and reveals a stair descending into the dark.',clue:true,puzzle:{target:[2,0,3,1]}},
 {title:'Names in the Dark',region:'fortress',x:700,y:352,label:'READ THE ARCHIVE',desc:'Read the fortress archive inside the keep.',xp:140,speaker:'THE ARCHIVE',dialogue:'Generals. Judges. A caliph’s own scribe. For three generations the Black Veil has not fought Baghdad — it has owned it. And here, in your father’s hand: “If I fall, my sons must finish what I could not.”',clue:true},
 {title:'The Price of Trust',region:'city',x:800,y:585,label:'SPEAK WITH LAYLA',desc:'Layla is waiting in the old market quarter. Hear what she has to say.',xp:120,speaker:'LAYLA',dialogue:'I was born inside the Black Veil. My brother still serves them. I came to Baghdad to watch you — and I stayed because I believed in you. Now you know what I am.',clue:false,choicePrompt:'What do you do?',choices:[{label:'Trust her. She chose you.',rel:{layla:2},flags:{trustLayla:true},response:'Then we finish this together.'},{label:'Demand the whole truth.',rel:{layla:1},flags:{trustLayla:true},response:'No more secrets. Not between us.'},{label:'Walk away.',rel:{layla:-1},flags:{trustLayla:false},response:'I should have told you sooner. I know.'}]},
 {title:'The Cost of Silence',region:'city',x:438,y:540,label:'CONFRONT HAKIM',desc:'Hakim knew your father better than he admitted. Find him near the courtyard.',xp:130,speaker:'HAKIM',dialogue:'I did not lie to you, Zayn. I only failed to tell you everything. Your father and I were sworn brothers in the Keepers. When he died, I ran. Let an old man choose courage one last time.',clue:false,choicePrompt:'Hakim bows his head and waits.',choices:[{label:'Forgive him.',rel:{hakim:2},flags:{hakimTrusted:true},response:'Thank you, my son.'},{label:'Cast him out.',rel:{hakim:-1},flags:{hakimTrusted:false},response:'I will still pray for you.'}]},
 {title:'A City Below',region:'underground',x:236,y:716,label:'DESCEND THE HIDDEN STAIR',desc:'Take the stair beneath the old mosque.',xp:120,speaker:'THE STAIR',dialogue:'Warm air rises to meet you, carrying the smell of wet stone and lamp oil. Far below, water is moving. Baghdad was built on top of another city — and that city is awake.',clue:true},
 {title:'River Under Stone',region:'underground',x:500,y:646,label:'FOLLOW THE UNDERGROUND RIVER',desc:'Follow the current through the forgotten city.',xp:130,speaker:'THE UNDERGROUND RIVER',dialogue:'The current pulls at your ankles, impossibly warm. In its black surface you see the reflection of lamps that should not be burning. Someone has been here recently.',clue:false},
 {title:'The Silent Library',region:'underground',x:654,y:350,label:'READ THE ARCHIVIST’S JOURNAL',desc:'Search the silent library for the archivist’s journal.',xp:140,speaker:'THE ARCHIVIST’S JOURNAL',dialogue:'“The Seal was never a treasure. It is a key — and a promise. Whoever holds it can open the first door beneath the Tigris, or lock it for another thousand years.”',clue:true},
 {title:'A Door Without a Key',region:'underground',x:806,y:545,label:'OPEN THE SEVEN-STAR LOCK',desc:'Open the seven-vault chamber.',xp:150,speaker:'THE SEVEN-STAR LOCK',dialogue:'Seven lamps kindle one by one around the vault. The last door does not open with force. It opens with patience.',clue:true,puzzle:{target:[1,3,0,2]}},
 {title:'The First Memory',region:'underground',x:952,y:472,label:'TOUCH THE FIRST MEMORY',desc:'Touch the memory stone behind the vault.',xp:170,speaker:'THE FIRST MEMORY',dialogue:'The stone shows you a night you never saw. Two brothers swear an oath over a sleeping child. One is your father. The other is Tariq al-Farooq — the man you were told died before you could walk. He leads the Black Veil.',clue:true},
 {title:'The Veil’s Hand',region:'city',x:770,y:600,label:'SEARCH THE CUSTOM HOUSE',desc:'Search the custom house for the Veil’s final orders.',xp:140,speaker:'THE CUSTOM HOUSE',dialogue:'A ledger of the last week. Every gate captain is bought. The governor’s private guard has been doubled — not to protect him, but to keep him inside.',clue:true},
 {title:'A Brother’s Choice',region:'city',x:850,y:640,label:'CHOOSE WHO YOU PROTECT',desc:'Layla’s brother has cornered you both. Decide who you will protect.',xp:150,speaker:'LAYLA',dialogue:'My brother is at the palace with fifty men. I can get you inside through the cistern — but I cannot promise we both walk out. Tell me what you want me to do.',clue:false,choicePrompt:'Choose what matters most.',choices:[{label:'Protect Layla.',flags:{protect:'layla'},rel:{layla:2},response:'Then I will keep you alive to see the dawn.'},{label:'Protect the city.',flags:{protect:'city'},rel:{layla:1},response:'Baghdad first. I understand.'},{label:'Trust both of you to stand together.',flags:{protect:'together'},rel:{layla:2},response:'Together, then. No one gets left behind.'}]},
 {title:'The Black Standard',region:'city',x:420,y:468,label:'REACH THE GOVERNOR’S PALACE',desc:'Reach the palace gate before midnight.',xp:140,speaker:'THE PALACE GATE',dialogue:'The black standard flies above the palace. Guards crowd the steps, but the cistern door beneath the eastern wall stands unguarded. Layla’s word was good.',clue:false},
 {title:'The Last Witness',region:'city',x:300,y:482,label:'SPEAK WITH THE WITNESS',desc:'Find the old servant who saw your father’s final night.',xp:150,speaker:'THE OLD SERVANT',dialogue:'Your father did not die in his bed. He went down to the vault with Tariq and a lamp. Only Tariq came back. He told the household that the Black Veil had killed him — then he took your father’s ring and wore it.',clue:true},
 {title:'The Empty Throne',region:'city',x:520,y:480,label:'ENTER THE AUDIENCE CHAMBER',desc:'Enter the palace audience chamber through the side court.',xp:150,speaker:'THE AUDIENCE CHAMBER',dialogue:'The audience chamber is empty but for a single figure standing before the carved screen. He turns. The face is older, harder — but it is the face from the memory stone.',clue:false},
 {title:'The Face Beneath',region:'city',x:360,y:490,label:'FACE TARIQ',desc:'Face the leader of the Black Veil.',xp:180,speaker:'TARIQ AL-FAROOQ',dialogue:'You look like him. I loved my brother, Zayn — and I killed him for that seal. He would have locked the truth away forever. I mean to use it. There is still a place for you at my side.',clue:false,choicePrompt:'The man who took everything from you waits for your answer.',choices:[{label:'Strike him down.',flags:{leaderFate:'slain'},response:'Tariq falls without another word. The Veil will need a new face — or none at all.'},{label:'Ask why he betrayed your father.',flags:{leaderFate:'heard'},response:'Because he chose a promise over his own blood. I chose Baghdad.'},{label:'Offer him a chance to surrender.',flags:{leaderFate:'spared'},response:'Tariq lowers his blade. “Perhaps there is more of him in you than I thought.”'}]},
 {title:'The City Holds Its Breath',region:'city',x:610,y:525,label:'DECIDE WHAT BAGHDAD HEARS',desc:'The city is waiting for the truth. Decide what to tell it.',xp:160,speaker:'THE CITY',dialogue:'Below the palace windows, Baghdad gathers in the square. Word of the Black Veil is already spreading. One voice could turn fear into fire — or into freedom.',clue:false,choicePrompt:'What will you tell them?',choices:[{label:'Tell the whole truth from the minaret.',flags:{truth:'public'},response:'Let the people hear everything. They have earned it.'},{label:'Keep the truth among those you trust.',flags:{truth:'private'},response:'Some truths are safer carried by a few.'},{label:'Let Hakim decide what is written.',flags:{truth:'hakim'},rel:{hakim:1},response:'Then I will write it as carefully as I can.'}]},
 {title:'The Ashes of Power',region:'city',x:900,y:545,label:'STOP THE RITUAL',desc:'Stop the Veil’s ritual at the old council house.',xp:170,speaker:'THE COUNCIL HOUSE',dialogue:'Braziers burn black and gold. The last of the Veil’s inner circle scatter as you enter. On the table lies the Seal of the Two Rivers, still warm. You are only a breath too late — and just in time.',clue:true},
 {title:'The River’s Verdict',region:'city',x:1110,y:500,label:'CHOOSE THE SEAL’S FATE',desc:'Carry the Seal to the bridge and decide what happens to it.',xp:180,speaker:'THE SEAL OF THE TWO RIVERS',dialogue:'The current below is black and patient. The Seal is heavier than it should be — heavy with every promise ever made over it.',clue:false,choicePrompt:'What will become of the Seal?',choices:[{label:'Give it to the people of Baghdad.',flags:{artifact:'people'},response:'You place it in the hands of the city. It is no longer yours to lose.'},{label:'Seal it beneath the city forever.',flags:{artifact:'hidden'},response:'You give it back to the dark, and tell no one where.'},{label:'Break it and scatter the pieces.',flags:{artifact:'destroyed'},response:'It breaks with a sound like a held breath. The river takes the pieces.'}]},
 {title:'Dawn Over Baghdad',region:'city',x:450,y:560,label:'WITNESS THE DAWN',desc:'Stand beneath the minaret as the first light reaches the city.',xp:170,speaker:'DAWN',dialogue:'The muezzin’s call drifts over the rooftops. Lamps go dark one by one. Baghdad is still here — scarred, awake, and free to choose what it becomes next.',clue:false},
 {title:'The House Remembers',region:'city',x:475,y:495,label:'RETURN TO THE COURTYARD',desc:'Return to the family courtyard and complete your story.',xp:250,speaker:'THE HOUSE OF AL-FAROOQ',dialogue:'The courtyard is just as you left it. Your father’s lamp still hangs by the door. You light it, and for the first time since that night, the house feels like it is breathing again.',clue:false}
];
function getMissionDef(i){return MISSION_DEFS[i]}
const SIDE_REGION_POOL=[...Array(17).fill('city'),...Array(10).fill('desert'),...Array(8).fill('fortress'),...Array(8).fill('underground'),...Array(7).fill('city')];
const SIDE_SLOTS={
 city:[[600,520],[660,560],[760,520],[810,600],[990,545],[1120,610],[420,545],[390,505],[500,640],[650,690],[960,720],[1180,700],[240,460],[130,520],[700,600],[930,540],[980,455],[300,600],[480,590],[790,620]],
 desert:[[260,650],[360,560],[500,520],[610,470],[700,430],[780,480],[900,640],[980,730],[1080,620],[190,400]],
 fortress:[[290,300],[360,360],[460,560],[550,470],[600,520],[680,560],[820,500],[900,400]],
 underground:[[320,480],[400,600],[520,400],[600,620],[700,620],[820,420],[900,560],[960,420]]
};
const sideCursor={city:0,desert:0,fortress:0,underground:0};
sideMissions.forEach((s,i)=>{const rg=SIDE_REGION_POOL[i],slot=SIDE_SLOTS[rg][sideCursor[rg]++%SIDE_SLOTS[rg].length];s.region=rg;s.x=slot[0];s.y=slot[1];s.reward=45+(i%5)*10;s.done=false;s.index=i});
const relicDefs=[
 {region:'city',x:620,y:505,name:'Astrolabe of Harun',note:'Its brass rete still turns with the stars.'},
 {region:'city',x:1160,y:560,name:'Pomegranate Coin',note:'Struck in Basra, the year your father was born.'},
 {region:'city',x:246,y:560,name:'Key of the Old House',note:'A small iron key, warm from the sun.'},
 {region:'city',x:600,y:735,name:'Traveler’s Prayer Stone',note:'Worn smooth by a thousand roads.'},
 {region:'city',x:980,y:680,name:'Miniature of a Lost Garden',note:'Painted lapis and gold. The garden no longer exists.'},
 {region:'city',x:380,y:672,name:'Silver Dinar of al-Mansur',note:'The first coin of the round city.'},
 {region:'city',x:890,y:760,name:'Fragment of a Blue Tile',note:'A single line of calligraphy: “What remains.”'},
 {region:'city',x:665,y:730,name:'Child’s Wooden Bird',note:'Its wings are worn by small, careful hands.'},
 {region:'desert',x:250,y:600,name:'Caravan Bell',note:'It still rings when the wind finds it.'},
 {region:'desert',x:530,y:372,name:'Bedouin Coffee Finjan',note:'The handle is mended with gold.'},
 {region:'desert',x:700,y:640,name:'Sun-Bleached Compass',note:'Its needle points not north, but home.'},
 {region:'desert',x:890,y:470,name:'Glass Vial of Desert Rain',note:'Impossibly, there is still rain inside.'},
 {region:'desert',x:1100,y:360,name:'Falconer’s Brass Ring',note:'A name is scratched inside: “Tariq.”'},
 {region:'fortress',x:300,y:520,name:'Watchman’s Whistle',note:'The garrison was called home by this sound.'},
 {region:'fortress',x:480,y:460,name:'Battered Shield Boss',note:'Dented by a blow meant for a king.'},
 {region:'fortress',x:700,y:580,name:'Sealed Dispatch',note:'The wax bears a veiled face.'},
 {region:'fortress',x:900,y:550,name:'Iron Arrowhead',note:'Forged in the mountains. Never loosed.'},
 {region:'underground',x:340,y:650,name:'River Pearl',note:'It glows faintly, like a captured lamp.'},
 {region:'underground',x:500,y:330,name:'Copper Lamp',note:'The oil in it has not dried in centuries.'},
 {region:'underground',x:700,y:560,name:'Archivist’s Spectacles',note:'One lens cracked. Still, it saw everything.'},
 {region:'underground',x:940,y:400,name:'Stone Tablet Fragment',note:'Three lines of old Babylonian script remain.'}
];
relicDefs.forEach(r=>r.found=false);

// ───────────────────────────────────────────────────────────────────────────
//  GAME LOGIC · state, chapters, dialogue, missions, puzzles, progression
// ───────────────────────────────────────────────────────────────────────────
let dialogueCallback=null,puzzleOpen=false,endingOpen=false,cardOpen=false,pendingChapter=0,strikeTimer=0,minimapTick=0;
let puzzle=null,quality='High',ac=null,masterGain=null,ambienceNodes=[];
const SAVE_KEY='shadow-of-baghdad-save-v2';
const runes=['✦','☾','☀','✧'];
const REGION_NAMES={city:'THE OLD CITY',desert:'THE WESTERN DESERT',fortress:'THE FORGOTTEN FORTRESS',underground:'THE CITY BELOW'};
function newState(){return{x:450,y:475,hp:100,xp:0,level:1,coins:0,chapter:0,mission:0,clues:0,relationships:{hakim:0,layla:0},flags:{},horse:false,language:'English',quality:'High',completed:false,playSeconds:0,region:'city'}}
function enterRegion(name,spawn){region=name;state.region=name;buildings.length=0;buildings.push(...regionBuildings[name]);if(spawn){state.x=spawn.x;state.y=spawn.y}}
function enterChapter(idx,spawnHere=true){const ch=CHAPTERS[idx];state.chapter=idx;timeOfDay=ch.time;weatherOverride=ch.weather||'';enterRegion(ch.region,spawnHere?ch.spawn:null)}
function isBlocked(){return !playing||cardOpen||dialogueOpen||modalOpen||puzzleOpen||endingOpen}
function getPhase(t=timeOfDay){if(t>=4.8&&t<6.5)return'dawn';if(t>=6.5&&t<16.5)return'day';if(t>=16.5&&t<19.2)return'golden';if(t>=19.2&&t<21.5)return'dusk';return'night'}
function getWeatherInfo(){
 if(region==='underground')return{icon:'◈',name:'THE CITY BELOW',sub:'COOL AIR · LAMPLIGHT'};
 if(weatherOverride==='sandstorm')return{icon:'≋',name:'SANDSTORM',sub:'LOW VISIBILITY · 34°C'};
 if(weatherOverride==='storm')return{icon:'☁',name:'STORM FRONT',sub:'UNSETTLED SKIES · 21°C'};
 const p=getPhase();return{icon:p==='night'?'☾':p==='day'?'☼':'◐',name:p==='golden'?'GOLDEN HOUR':p==='dusk'?'AFTERGLOW':p==='night'?'MOONLIT NIGHT':p==='dawn'?'FIRST LIGHT':'HIGH SUN',sub:p==='night'?'CLEAR SKIES · 19°C':'WARM WINDS · 28°C'};
}
function addXp(n){state.xp+=n;let leveled=false;while(state.xp>=state.level*100){state.xp-=state.level*100;state.level++;leveled=true}if(leveled){playSfx('level');setToast('RENOWN INCREASED · LEVEL '+state.level)}}
function addRel(k,v){state.relationships[k]=(state.relationships[k]||0)+v}
function getActionTarget(){
 if(isBlocked())return null;
 const d=getMissionDef(state.mission);
 if(d&&region===d.region){const dx=state.x-d.x,dy=state.y-d.y;if(dx*dx+dy*dy<=54*54)return{kind:'mission',x:d.x,y:d.y,label:d.label,def:d}}
 if(trackedSide>=0&&trackedSide<sideMissions.length){const s=sideMissions[trackedSide];if(!s.done&&s.region===region&&Math.hypot(state.x-s.x,state.y-s.y)<=42)return{kind:'side',x:s.x,y:s.y,label:'COMPLETE · '+s.name.toUpperCase(),side:s}}
 let bestR=null,bestD=34;for(const r of relicDefs){if(r.found||r.region!==region)continue;const dd=Math.hypot(state.x-r.x,state.y-r.y);if(dd<bestD){bestD=dd;bestR=r}}
 if(bestR)return{kind:'relic',x:bestR.x,y:bestR.y,label:'COLLECT · '+bestR.name.toUpperCase(),relic:bestR};
 let bestN=null;bestD=44;for(const n of(regionNpcs[region]||[])){const dd=Math.hypot(state.x-n.x,state.y-n.y);if(dd<bestD){bestD=dd;bestN=n}}
 if(bestN)return{kind:'npc',x:bestN.x,y:bestN.y,label:'SPEAK · '+bestN.name.toUpperCase(),npc:bestN};
 if(region==='city'&&Math.hypot(state.x-575,state.y-700)<44)return{kind:'horse',x:575,y:700,label:state.horse?'DISMOUNT':'RIDE THE DESERT HORSE'};
 return null;
}
function getObjectivePoint(){if(!gameStarted)return null;const d=getMissionDef(state.mission);if(!d||d.region!==region)return null;return{x:d.x,y:d.y,label:d.label}}
function drawSideMarker(){if(trackedSide<0)return;const s=sideMissions[trackedSide];if(!s||s.done||s.region!==region)return;const x=s.x,y=s.y,p=1+Math.sin(clock*4+s.x)*.12;ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(224,165,88,.65)';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(x,y+2,12*p,6*p,0,0,Math.PI*2);ctx.stroke();ctx.globalCompositeOperation='source-over';const by=y-20+Math.sin(clock*2.8+s.x)*3;poly(ctx,[[x,by-7],[x+6,by],[x,by+7],[x-6,by]],'#d9a55e','#f4d5a4',1);ctx.restore()}
function talkToNpc(npc){
 const linesByKind={
  scholar:['The old stones remember more than the scribes wrote down.','Your father once asked me the same question. I gave him a different answer.','Beneath every city there is another city. Beneath every lie, a smaller truth.'],
  guard:['Move along. The night belongs to those who watch it.','I have seen the black seal before. I did not like what it bought.','Keep your blade close and your questions closer.'],
  civilian:['The market was quiet today. Too quiet for a Thursday.','They say a rider came from the east with no face.','My grandmother left this house the night the lamps went dark.'],
  ally:['The river is low. That means someone has been opening the old sluices.','I know this road. Trust me — for as far as you can.','When this is over, I want to see the desert in the morning.']
 };
 const arr=linesByKind[npc.kind]||linesByKind.civilian;const text=arr[(Math.floor(clock+npc.x)%arr.length+arr.length)%arr.length];
 showDialogue({speaker:npc.name.toUpperCase(),text});
}
function showDialogue({speaker,text,choices,onClose}){
 dialogueOpen=true;dialogueCallback=onClose||null;$('speaker').textContent=speaker||'ZAYN';$('dialogue-text').textContent=text;
 const box=$('dialogue-actions');box.innerHTML='';
 if(choices&&choices.length){choices.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c.label;if(i>0)b.className='secondary';b.onclick=()=>{closeDialogue(true);if(c.action)c.action()};box.appendChild(b)})}
 else{const b=document.createElement('button');b.textContent='CONTINUE';b.onclick=()=>{const cb=dialogueCallback;dialogueCallback=null;closeDialogue(true);if(cb)cb()};box.appendChild(b)}
 $('dialogue').classList.add('open');$('interaction-hint').classList.remove('visible');playSfx('page');
}
function closeDialogue(silent){$('dialogue').classList.remove('open');dialogueOpen=false;if(!silent)dialogueCallback=null}
function applyChoice(c){if(c.rel)for(const k in c.rel)addRel(k,c.rel[k]);if(c.flags)Object.assign(state.flags,c.flags)}
function showChoice(d){showDialogue({speaker:d.choiceSpeaker||'ZAYN',text:d.choicePrompt||'What will you do?',choices:d.choices.map(c=>({label:c.label,action:()=>{applyChoice(c);finishCurrentMission()}}))})}
function handleMissionTarget(d){
 if(d.puzzle){openPuzzle(d);return}
 if(d.dialogue){showDialogue({speaker:d.speaker||'ZAYN',text:d.dialogue,onClose:()=>{if(d.choices)showChoice(d);else finishCurrentMission()}});return}
 if(d.choices)showChoice(d);else finishCurrentMission();
}
function finishCurrentMission(){
 const d=getMissionDef(state.mission);if(!d)return;
 if(d.clue)state.clues++;
 if(state.mission===0)interactables[0].done=true;
 state.coins+=25;addXp(d.xp||100);state.mission++;
 playSfx('complete');
 if(state.mission>=MISSION_DEFS.length){state.completed=true;playing=true;updateHud();saveGame(true);showEnding();return}
 activeMission=state.mission;
 const nextCh=chapterOfMission(state.mission);
 setToast('MISSION COMPLETE · +'+(d.xp||100)+' RENOWN');
 if(nextCh>state.chapter){enterChapter(nextCh,true);updateHud();saveGame(true);showChapterCard(nextCh);return}
 updateHud();saveGame(true);
}
function completeSide(side){
 if(side.done)return;side.done=true;state.coins+=side.reward;addXp(55);if(trackedSide===side.index)trackedSide=-1;setToast('SIDE QUEST COMPLETE · '+side.name.toUpperCase());playSfx('complete');updateHud();saveGame(true);
}
function collectRelic(r){
 if(r.found)return;r.found=true;state.coins+=15;addXp(35);setToast('HISTORICAL RELIC · '+r.name.toUpperCase());playSfx('relic');updateHud();saveGame(true);
}
function trackSide(i){
 const s=sideMissions[i];if(!s||s.done)return;trackedSide=i;closeModal('journal');setToast('TRACKING · '+s.name.toUpperCase());updateHud();playSfx('page');
}
function handleInteraction(){
 if(isBlocked())return;const t=getActionTarget();if(!t)return;
 if(t.kind==='mission')handleMissionTarget(t.def);
 else if(t.kind==='side')completeSide(t.side);
 else if(t.kind==='relic')collectRelic(t.relic);
 else if(t.kind==='npc')talkToNpc(t.npc);
 else if(t.kind==='horse'){state.horse=!state.horse;setToast(state.horse?'MOUNTED · THE ROAD IS YOURS':'DISMOUNTED');playSfx('page');updateHint()}
}
function doStrike(){if(isBlocked())return;strikeTimer=.28;playSfx('slash')}
function drawCombatFx(){if(strikeTimer<=0)return;const t=1-strikeTimer/.28;ctx.save();ctx.translate(state.x,state.y-8);ctx.globalAlpha=1-t;ctx.strokeStyle='#f5dca8';ctx.lineWidth=3*(1-t)+1.2;ctx.beginPath();ctx.ellipse(0,0,26+t*16,13+t*8,-.6+t*1.5,0,Math.PI*1.25);ctx.stroke();ctx.restore()}

// star-lock puzzle
function openPuzzle(d){puzzle={def:d,cur:[0,0,0,0],target:d.puzzle.target.slice()};puzzleOpen=true;$('puzzle').classList.add('open');renderPuzzle();playSfx('page');$('interaction-hint').classList.remove('visible')}
function closePuzzle(){puzzleOpen=false;puzzle=null;$('puzzle').classList.remove('open')}
function renderPuzzle(){
 if(!puzzle)return;const p=$('puzzle');
 p.querySelector('.puzzle-title').textContent=puzzle.def.title.toUpperCase();
 p.querySelector('.puzzle-copy').textContent=puzzle.def.title==='The Keeper’s Seal'?'Turn the four bronze stars until the constellation wakes.':'Seven lamps guard the vault. Set the four dials to the pattern of the river.';
 p.querySelector('.puzzle-dials').innerHTML=puzzle.cur.map((v,i)=>`<button class="dial" data-dial="${i}" aria-label="Rotate star ${i+1}"><small>STAR ${['I','II','III','IV'][i]}</small><span>${runes[v]}</span><em>${['✦','☾','☀','✧'][v]===runes[v]?'':''}${v+1} / 4</em></button>`).join('<i>◇</i>');
 p.querySelector('.puzzle-msg').textContent=puzzle.msg||'Each star holds four faces. Click to turn.';
}
function solvePuzzleAttempt(){
 if(!puzzle)return;const ok=puzzle.cur.every((v,i)=>v===puzzle.target[i]);
 if(ok){$('puzzle').classList.remove('open');puzzleOpen=false;puzzle=null;state.coins+=40;playSfx('complete');finishCurrentMission();return}
 puzzle.cur=[0,0,0,0];puzzle.msg='The stone grinds, shudders, and resets. Listen to the pattern and try again.';playSfx('fail');renderPuzzle();
}

// ───────────────────────────────────────────────────────────────────────────
//  INTERFACE · HUD, journal, settings, chapter cards, endings
// ───────────────────────────────────────────────────────────────────────────
let journalTab='missions';
function setToast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');toastTimer=3.0}
function updateHud(){
 const d=getMissionDef(state.mission),ch=CHAPTERS[state.chapter];
 $('chapter-label').textContent='CHAPTER '+ch.roman;$('region-label').textContent=(ch.regionLabel||REGION_NAMES[region]||'BAGHDAD').toUpperCase();
 if(d){$('quest-title').textContent=d.title;$('quest-description').textContent=d.desc;$('quest-count').textContent=String(Math.min(state.mission+1,30)).padStart(2,'0')+' / 30';$('quest-progress').style.width=(state.mission/MISSION_DEFS.length*100)+'%'}
 else{$('quest-title').textContent='The Story Is Yours';$('quest-description').textContent='Explore a city that remembers. Side quests and hidden relics still wait in every quarter.';$('quest-count').textContent='30 / 30';$('quest-progress').style.width='100%'}
 $('level').textContent=String(state.level).padStart(2,'0');$('health-value').textContent=Math.round(state.hp);$('health-bar').style.width=clamp(state.hp,0,100)+'%';
 const need=state.level*100;$('xp-bar').style.width=clamp(state.xp/need*100,0,100)+'%';$('xp-value').textContent=state.xp+' / '+need;$('coin-count').textContent=state.coins;
 const mapTitle=document.querySelector('.map-heading span');if(mapTitle)mapTitle.textContent=REGION_NAMES[region]||'THE OLD CITY';
 updateDynamicHud();
}
function updateDynamicHud(){
 const t=getActionTarget(),hint=$('interaction-hint');
 if(t){hint.classList.add('visible');hint.querySelector('span').textContent=t.label}else hint.classList.remove('visible');
 const w=getWeatherInfo();document.querySelector('.weather-icon').textContent=w.icon;$('weather-name').textContent=w.name;$('weather-sub').textContent=w.sub;
 const hours=Math.floor(timeOfDay),mins=Math.floor((timeOfDay-hours)*60),hh=String(hours).padStart(2,'0'),mm=String(mins).padStart(2,'0');const phase=getPhase();$('world-time').textContent=(phase==='golden'?'GOLDEN HOUR':phase==='dusk'?'DUSK':phase==='dawn'?'DAWN':phase==='night'?'NIGHT':'DAY')+' · '+hh+':'+mm;
 const lat=(33.18+state.y/860*.24).toFixed(2),lon=(44.24+state.x/1220*.27).toFixed(2);const coords=$('coords');if(coords)coords.textContent=lat+'° N · '+lon+'° E';
}
function drawMinimap(){
 const c=mctx,S=176;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,S,S);
 const themes={city:{water:'#385754',land:'#77654b',block:'#382f25',blockTop:'#c1a274',road:'#d7bc8c'},desert:{water:'#3e6f6b',land:'#b48756',block:'#8c724f',blockTop:'#e0c08a',road:'#d9b27d'},fortress:{water:'#3a4a50',land:'#665f55',block:'#39332c',blockTop:'#b6a58b',road:'#b6a080'},underground:{water:'#1e4350',land:'#151f24',block:'#0d1519',blockTop:'#6d8a87',road:'#436b6e'}};
 const th=themes[region]||themes.city;c.fillStyle=th.land;c.fillRect(0,0,S,S);
 const k=region==='underground'?.155:.175,ox=S/2-state.x*k,oy=S/2-state.y*k;
 c.save();c.beginPath();c.rect(0,0,S,S);c.clip();c.translate(ox,oy);c.scale(k,k);
 c.fillStyle=th.land;c.fillRect(0,0,world.w,world.h);
 // water features
 c.fillStyle=th.water;
 if(region==='city'){c.beginPath();c.moveTo(1108,-40);c.bezierCurveTo(1090,160,1160,330,1110,520);c.bezierCurveTo(1080,690,1160,800,1100,900);c.lineTo(1240,900);c.lineTo(1240,-40);c.fill();c.fillStyle='#b6a067';c.fillRect(1008,464,108,58);c.fillStyle=th.water;c.fillRect(846,500,60,30)}
 else if(region==='desert'){c.beginPath();c.ellipse(750,604,108,62,0,0,7);c.fill();c.strokeStyle=th.road;c.lineWidth=22;c.lineCap='round';c.beginPath();c.moveTo(250,740);c.bezierCurveTo(360,600,520,520,560,430);c.bezierCurveTo(620,360,760,370,860,330);c.lineTo(1030,210);c.stroke()}
 else if(region==='underground'){c.beginPath();c.moveTo(-40,560);c.bezierCurveTo(180,470,380,640,610,575);c.bezierCurveTo(820,515,1010,620,1260,520);c.lineTo(1260,650);c.bezierCurveTo(1010,740,820,630,610,690);c.bezierCurveTo(390,750,180,590,-40,690);c.fill()}
 // city roads
 if(region==='city'){c.strokeStyle='rgba(222,194,144,.28)';c.lineWidth=30;c.lineCap='round';c.beginPath();c.moveTo(185,520);c.bezierCurveTo(360,470,470,540,620,505);c.bezierCurveTo(760,470,820,520,1020,480);c.stroke();c.lineWidth=18;c.beginPath();c.moveTo(580,300);c.lineTo(1050,650);c.stroke()}
 if(region==='fortress'){c.fillStyle='rgba(180,164,136,.16)';c.beginPath();c.ellipse(610,470,230,142,0,0,7);c.fill();c.fillStyle='rgba(160,144,118,.2)';c.fillRect(560,680,80,180)}
 // buildings
 for(const b of buildings){const special=b.type==='fortwall'||b.type==='archivewall'||b.type==='mountain'||b.type==='cliff'||b.type==='cavewall'||b.type==='ruin'||b.type==='crt'||b.type==='gate'||b.type==='well';c.fillStyle=special?th.block:th.blockTop;c.globalAlpha=special?.75:.9;c.fillRect(b.x,b.y,b.w,b.d);c.globalAlpha=.35;c.fillStyle='#000';c.fillRect(b.x+b.w*.45,b.y+b.d*.55,b.w*.6,b.d*.5);c.globalAlpha=1}
 // NPCs
 c.fillStyle='rgba(244,231,204,.65)';for(const n of(regionNpcs[region]||[])){c.beginPath();c.arc(n.x,n.y,13,0,7);c.fill()}
 // tracked side
 if(trackedSide>=0){const s=sideMissions[trackedSide];if(s&&!s.done&&s.region===region){c.fillStyle='#e3a45c';c.beginPath();c.arc(s.x,s.y,18,0,7);c.fill();c.strokeStyle='#2a1b0e';c.lineWidth=5;c.stroke()}}
 // objective
 const o=getObjectivePoint();if(o){c.save();c.translate(o.x,o.y);c.rotate(Math.PI/4);c.fillStyle='#f8d896';c.fillRect(-25,-25,50,50);c.strokeStyle='#2a1c0c';c.lineWidth=5;c.strokeRect(-25,-25,50,50);c.restore()}
 // player
 c.fillStyle='rgba(20,18,15,.55)';c.beginPath();c.arc(state.x,state.y,34,0,7);c.fill();c.fillStyle='#fff7e4';c.beginPath();c.arc(state.x,state.y,23,0,7);c.fill();c.strokeStyle='#2b241c';c.lineWidth=5;c.stroke();
 c.restore();
 // map grid + compass
 c.strokeStyle='rgba(230,210,175,.1)';c.lineWidth=1;for(let i=1;i<4;i++){c.beginPath();c.moveTo(i*S/4,0);c.lineTo(i*S/4,S);c.moveTo(0,i*S/4);c.lineTo(S,i*S/4);c.stroke()}
 c.fillStyle='rgba(16,14,12,.82)';c.beginPath();c.arc(S-19,20,12,0,7);c.fill();c.fillStyle='#e7cb94';c.font='700 9px Manrope, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('N',S-19,20);c.textBaseline='alphabetic';
}
function renderJournal(tab){
 journalTab=tab||'missions';document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===journalTab));
 const box=$('journal-content');let html='';
 if(journalTab==='missions'){
  const from=Math.max(0,state.mission-2),to=Math.min(MISSION_DEFS.length,state.mission+4);
  if(state.completed)html+='<div class="journal-entry done"><b>All Thirty Missions Complete</b><p>Baghdad remembers the name of Zayn al-Farooq. The city is yours to explore; every side quest and relic remains.</p><span class="entry-status">COMPLETE</span></div>';
  for(let i=from;i<to;i++){const d=MISSION_DEFS[i],status=i<state.mission?'COMPLETED':i===state.mission?'ACTIVE':'LOCKED';html+=`<div class="journal-entry ${i<state.mission?'done':''}"><span class="entry-status">${status}</span><b>${String(i+1).padStart(2,'0')} · ${d.title}</b><p>${i<=state.mission?d.desc:'A sealed page. Continue your journey to discover it.'}</p></div>`}
 }
 else if(journalTab==='side'){
  const done=sideMissions.filter(s=>s.done).length;
  html+=`<div class="side-summary"><b>${done} / 50 side quests complete</b><span>Track a task, then reach its marker and press E.</span></div>`;
  const order=['city','desert','fortress','underground'];
  const avail=sideMissions.filter(s=>!s.done).sort((a,b)=>{const ar=order.indexOf(a.region),br=order.indexOf(b.region);const ac=ar===order.indexOf(region)?0:1,bc=br===order.indexOf(region)?0:1;return ac-bc||ar-br||a.index-b.index});
  if(!avail.length)html+='<div class="journal-entry done"><b>Every side quest is complete.</b><p>The people of Baghdad will not forget your kindness.</p></div>';
  for(const s of avail){html+=`<div class="journal-entry side-entry"><button class="track-btn ${trackedSide===s.index?'tracked':''}" data-track="${s.index}">${trackedSide===s.index?'TRACKED':'TRACK'}</button><b>${s.name}</b><p>${s.desc} <em>· ${REGION_NAMES[s.region]} · ${s.reward} dirhams</em></p></div>`}
  const complete=sideMissions.filter(s=>s.done).slice(-6);
  if(complete.length){html+='<div class="side-done-head">RECENTLY COMPLETED</div>';for(const s of complete)html+=`<div class="journal-entry done compact"><span class="entry-status">DONE</span><b>${s.name}</b></div>`}
 }
 else if(journalTab==='clues'){
  html+=`<div class="side-summary"><b>${state.clues} cipher clues uncovered</b><span>${relicDefs.filter(r=>r.found).length} / ${relicDefs.length} historical relics recovered</span></div>`;
  for(const rg of ['city','desert','fortress','underground']){html+=`<div class="relic-region">${REGION_NAMES[rg]}</div>`;for(const r of relicDefs.filter(r=>r.region===rg)){html+=r.found?`<div class="journal-entry done compact"><span class="entry-status">FOUND</span><b>${r.name}</b><p>${r.note}</p></div>`:`<div class="journal-entry locked compact"><b>? ? ?</b><p>An undiscovered relic waits somewhere in this region.</p></div>`}}
 }
 else if(journalTab==='people'){
  const bars=[['Hakim','hakim','Keeper of the Old Histories'],['Layla','layla','Desert guide · born of the Veil'],['Tariq al-Farooq','tariq','Leader of the Black Veil']];
  html+='<p class="people-intro">Every conversation leaves a mark. Your bonds shape who stands beside you at the end.</p>';
  for(const [name,key,role] of bars){if(key==='tariq'&&state.mission<23){html+=`<div class="journal-entry locked"><b>? ? ?</b><p>The leader of the Black Veil is still hidden.</p></div>`;continue}let val=key==='tariq'?0:state.relationships[key];let pct=clamp((val+3)/6*100,0,100);let label=val>=2?'TRUSTED':val>=1?'WARM':val>=0?'WARY':val>=-1?'STRAINED':'BROKEN';if(key==='tariq'){label=(state.flags.leaderFate||'UNRESOLVED').toUpperCase();pct=state.flags.leaderFate==='spared'?80:state.flags.leaderFate==='heard'?55:state.flags.leaderFate==='slain'?25:10}html+=`<div class="journal-entry person"><b>${name}</b><span class="entry-status">${label}</span><p>${role}</p><div class="bond-track"><i style="width:${pct}%"></i></div></div>`}
  html+=`<div class="journal-entry"><b>Your Choices</b><p>Trust in Layla: ${state.flags.trustLayla===undefined?'—':state.flags.trustLayla?'Yes':'Guarded'} · Truth: ${state.flags.truth?state.flags.truth.toUpperCase():'—'} · The Seal: ${state.flags.artifact?state.flags.artifact.toUpperCase():'—'}</p></div>`;
 }
 box.innerHTML=html;
}
function openJournal(tab){
 if(isBlocked()&&!modalOpen)return;modalOpen=true;closeAllModals(true);$('journal').classList.add('open');renderJournal(tab||journalTab);playSfx('page');
}
function closeModal(id){const el=$(id);if(el)el.classList.remove('open');modalOpen=!!document.querySelector('#journal.open, #settings.open')}
function closeAllModals(keepFlag){document.querySelectorAll('#journal.open,#settings.open').forEach(el=>el.classList.remove('open'));if(!keepFlag)modalOpen=false}
function toggleJournal(){if($('journal').classList.contains('open')){closeModal('journal');return}if(endingOpen||puzzleOpen||cardOpen)return;if(dialogueOpen)return;openJournal()}
function toggleSettings(){if($('settings').classList.contains('open')){closeModal('settings');return}if(endingOpen||puzzleOpen||cardOpen||dialogueOpen)return;closeAllModals(true);modalOpen=true;syncSettingsUI();$('settings').classList.add('open');playSfx('page')}
function syncSettingsUI(){$('quality').value=state.quality||'High';$('language').value=state.language==='اردو'?'اردو':'English';$('sound-toggle').classList.toggle('on',audioOn);$('sound-toggle').textContent=audioOn?'ON':'OFF'}
function applyQuality(){quality=state.quality||'High';const shell=$('game-shell');shell.classList.remove('quality-low','quality-medium','quality-high','quality-ultra');shell.classList.add('quality-'+quality.toLowerCase())}
const LANG={English:{begin:'BEGIN YOUR JOURNEY',current:'CURRENT OBJECTIVE',journal:'Journal',settings:'Settings',orbit:'THE CITY REMEMBERS WHAT THE WORLD HAS FORGOTTEN.',sub:'AN INTERACTIVE ADVENTURE'},Urdu:{begin:'اپنا سفر شروع کریں',current:'موجودہ مقصد',journal:'دفترِ یادداشت',settings:'ترتیبات',orbit:'شہر وہ یاد رکھتا ہے جو دنیا بھول چکی ہے۔',sub:'ایک interactive مہم'}};
function applyLanguage(){
 const l=state.language==='اردو'?'Urdu':'English',t=LANG[l];document.documentElement.lang=l==='Urdu'?'ur':'en';const bb=document.querySelector('#begin-button span');if(bb)bb.textContent=t.begin;
 const qe=document.querySelector('.quest-card .eyebrow');if(qe)qe.innerHTML='<span class="quest-diamond">◇</span> '+t.current;
 const jh=document.querySelector('.journal-card h2');if(jh)jh.textContent=t.journal;const sh=document.querySelector('.settings-card h2');if(sh)sh.textContent=t.settings;
 const pt=document.querySelector('.title-lockup p');if(pt)pt.textContent=l==='Urdu'?t.orbit:'THE CITY REMEMBERS WHAT THE WORLD HAS FORGOTTEN.';
 const sn=document.querySelector('.brand small');if(sn)sn.textContent=l==='Urdu'?'ایک تاریخی مہم':'AN INTERACTIVE ADVENTURE';
}

// ───────────────────────────────────────────────────────────────────────────
//  SAVE / LOAD · endings · chapter cards
// ───────────────────────────────────────────────────────────────────────────
function serialize(){return{v:2,savedAt:Date.now(),state:{...state,flags:{...state.flags},relationships:{...state.relationships}},sideDone:sideMissions.map(s=>s.done),relicDone:relicDefs.map(r=>r.found),trackedSide,timeOfDay,weatherOverride,region}}
function saveGame(silent=false){
 if(!gameStarted)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(serialize()))}catch(e){}
 const st=$('save-status');if(st)st.textContent='● SAVED '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
 if(!silent)setToast('JOURNEY SAVED');
}
function loadGame(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;const s=JSON.parse(raw);if(!s||!s.state)return false;
  Object.assign(state,newState(),s.state);state.relationships=Object.assign({hakim:0,layla:0},s.state.relationships||{});state.flags=Object.assign({},s.state.flags||{});
  sideMissions.forEach((q,i)=>q.done=!!(s.sideDone&&s.sideDone[i]));relicDefs.forEach((r,i)=>r.found=!!(s.relicDone&&s.relicDone[i]));trackedSide=(typeof s.trackedSide==='number')?s.trackedSide:-1;
  sideMissions.forEach((q,i)=>{if(typeof q.region!=='string'){const rg=SIDE_REGION_POOL[i];}}); // regions are rebuilt above
  timeOfDay=(typeof s.timeOfDay==='number')?s.timeOfDay:19;weatherOverride=s.weatherOverride||'';region=s.region||'city';state.region=region;
  buildings.length=0;buildings.push(...regionBuildings[region]);activeMission=state.mission;interactables[0].done=state.mission>0;
  quality=state.quality||'High';audioOn=true;applyQuality();syncSettingsUI();applyLanguage();updateHud();return true;
 }catch(e){return false}
}
function hasSave(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;const s=JSON.parse(raw);return!!(s&&s.state)}catch(e){return false}}
function showChapterCard(idx){
 pendingChapter=idx;cardOpen=true;const ch=CHAPTERS[idx],card=$('chapter-card');const breaks=['THE NIGHT<br>OF SHADOWS','THE LOST<br>SECRET','THE DESERT<br>JOURNEY','THE FORGOTTEN<br>FORTRESS','BETRAYAL','THE UNDERGROUND<br>CITY','THE FINAL<br>SHADOW'];
 card.querySelector('.chapter-overline').textContent=ch.overline;card.querySelector('.chapter-number').textContent=ch.roman;card.querySelector('h2').innerHTML=breaks[idx];card.querySelector('p').textContent=ch.line;card.classList.add('open');playSfx('chapter');
}
function dismissChapterCard(){
 const wasCard=$('chapter-card');if(!wasCard.classList.contains('open'))return;wasCard.classList.remove('open');cardOpen=false;playing=true;gameStarted=true;const ch=CHAPTERS[pendingChapter];setToast('CHAPTER '+ch.roman+' · '+ch.title);updateHud();saveGame(true);playSfx('chapter');
}
const ENDINGS={
 dawn:{title:'THE DAWN OF THE PEOPLE',sub:'THE SEAL BELONGS TO BAGHDAD',text:'You told the city everything, and laid the Seal in the hands of its people. Layla stands beside you at the minaret as the first light finds the rooftops. The Black Veil is not defeated by a sword, but by a city that refuses to look away. In the morning, the lamps are lit by ordinary hands.'},
 silentThrone:{title:'THE SILENT THRONE',sub:'WHAT IS HIDDEN IS STILL HELD',text:'You kept the Seal from the world and the truth in a small, quiet room. Baghdad sleeps soundly, never knowing how close it came to the edge. You carry the weight alone now — a throne no one can see, and a shadow that answers only to you.'},
 ashes:{title:'THE ASHES OF THE VEIL',sub:'NOTHING IS EVER FULLY BURIED',text:'Tariq falls, and the Seal breaks and scatters into the Tigris. The Veil collapses into its own darkness. Peace arrives with the dawn — yet you know that what was destroyed can be found again by someone less careful than you.'},
 lastShadow:{title:'THE LAST SHADOW',sub:'MERCY IS NOT FORGIVENESS',text:'You spare Tariq, and he walks out of the palace alive. The Veil endures as a whisper rather than a blade. You spend your years listening for it in the dark — but Baghdad is free, and the choosing was yours.'},
 crown:{title:'THE RIVER’S CROWN',sub:'AN IMPERFECT, LIVING DAWN',text:'The Seal is given to the people, but the truth reaches them slowly, carried only by those you trust. Baghdad’s dawn is imperfect and real. You remain its quiet guardian, never certain you did enough — and that uncertainty is its own kind of wisdom.'}
};
function computeEnding(){
 const f=state.flags,r=state.relationships;
 if(f.leaderFate==='spared')return'lastShadow';
 if(f.artifact==='destroyed'&&f.leaderFate==='slain')return'ashes';
 if(f.artifact==='people'&&f.truth==='public'&&r.layla>=2)return'dawn';
 if(f.artifact==='hidden'&&f.truth!=='public')return'silentThrone';
 return'crown';
}
function showEnding(){
 const key=computeEnding(),e=ENDINGS[key],f=state.flags;endingOpen=true;$('interaction-hint').classList.remove('visible');
 const rec=[['Layla',f.trustLayla===false?'Kept at a distance':f.trustLayla?'Trusted':'—'],['Tariq',f.leaderFate||'—'],['The Truth',f.truth?f.truth.toUpperCase():'—'],['The Seal',f.artifact?f.artifact.toUpperCase():'—'],['Those Protected',f.protect?f.protect.toUpperCase():'—'],['Hakim',state.relationships.hakim>=1?'FORGIVEN':state.relationships.hakim<=-1?'CAST OUT':'—']];
 const el=$('ending');el.innerHTML=`<div class="ending-card"><div class="eyebrow">YOUR JOURNEY ENDS · BAGHDAD, AT DAWN</div><h2>${e.title}</h2><div class="ending-sub">${e.sub}</div><div class="ending-rule"></div><p class="ending-text">${e.text}</p><div class="ending-stats"><div><b>30 / 30</b><small>STORY MISSIONS</small></div><div><b>${sideMissions.filter(s=>s.done).length} / 50</b><small>SIDE QUESTS</small></div><div><b>${relicDefs.filter(r=>r.found).length} / ${relicDefs.length}</b><small>HISTORICAL RELICS</small></div><div><b>LEVEL ${state.level}</b><small>RENOWN</small></div></div><div class="ending-recap">${rec.map(([k,v])=>`<span><i>${k}</i>${v}</span>`).join('')}</div><div class="ending-actions"><button class="gold-button" id="ending-explore">CONTINUE EXPLORING BAGHDAD</button><button class="outline-button" id="ending-new">BEGIN A NEW JOURNEY</button></div><div class="ending-note">Five possible endings · Your choices wrote this one</div></div>`;
 el.classList.add('open');playSfx('ending');saveGame(true);
 el.querySelector('#ending-explore').onclick=()=>{endingOpen=false;el.classList.remove('open');updateHud();saveGame(true)};
 el.querySelector('#ending-new').onclick=()=>{try{localStorage.removeItem(SAVE_KEY)}catch(err){}location.reload()};
}

// ───────────────────────────────────────────────────────────────────────────
//  AUDIO · a quiet procedural score (Web Audio, no external assets)
// ───────────────────────────────────────────────────────────────────────────
function initAudio(){
 if(ac){if(ac.state==='suspended')ac.resume();return}
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();masterGain=ac.createGain();masterGain.gain.value=audioOn?.32:0;masterGain.connect(ac.destination);buildAmbience()}catch(e){ac=null}
}
function buildAmbience(){
 if(!ac)return;const t=ac.currentTime;
 const droneGain=ac.createGain();droneGain.gain.value=.055;droneGain.connect(masterGain);
 [73.42,110,146.83].forEach((f,i)=>{const o=ac.createOscillator();o.type=i===2?'sine':'triangle';o.frequency.value=f;const g=ac.createGain();g.gain.value=i===0?.5:i===1?.25:.1;const lfo=ac.createOscillator();lfo.frequency.value=.05+i*.018;const lg=ac.createGain();lg.gain.value=.02+i*.01;lfo.connect(lg).connect(o.frequency);o.connect(g).connect(droneGain);o.start(t);lfo.start(t);ambienceNodes.push(o,lfo)});
 try{const len=Math.floor(ac.sampleRate*2),buf=ac.createBuffer(1,len,ac.sampleRate),data=buf.getChannelData(0);for(let i=0;i<len;i++)data[i]=Math.random()*2-1;const src=ac.createBufferSource();src.buffer=buf;src.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=380;f.Q.value=.55;const ng=ac.createGain();ng.gain.value=.03;const lfo=ac.createOscillator();lfo.frequency.value=.11;const lg=ac.createGain();lg.gain.value=.018;lfo.connect(lg).connect(ng.gain);src.connect(f).connect(ng).connect(masterGain);src.start(t);lfo.start(t);ambienceNodes.push(src,lfo)}catch(e){}
}
function playSfx(kind){
 if(!ac||!audioOn)return;try{const t=ac.currentTime;const note=(freq,start,dur,type='sine',vol=.12)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t+start);g.gain.exponentialRampToValueAtTime(vol,t+start+.025);g.gain.exponentialRampToValueAtTime(.0001,t+start+dur);o.connect(g).connect(masterGain);o.start(t+start);o.stop(t+start+dur+.08)};
  switch(kind){
   case'complete':note(392,0,.35,'triangle',.07);note(523.25,.11,.4,'triangle',.07);note(659.25,.23,.65,'sine',.06);break;
   case'relic':note(880,0,.3,'sine',.06);note(1174.66,.09,.55,'sine',.045);break;
   case'page':note(330,0,.13,'triangle',.035);break;
   case'fail':note(110,0,.35,'sawtooth',.04);note(98,.14,.42,'sawtooth',.035);break;
   case'slash':note(190,0,.12,'sawtooth',.035);note(760,.01,.07,'square',.018);break;
   case'level':[523.25,659.25,783.99,1046.5].forEach((f,i)=>note(f,i*.09,.55,'sine',.055));break;
   case'chapter':[130.81,196,261.63,392].forEach((f,i)=>note(f,i*.18,1.2,'sine',.05));break;
   case'ending':[261.63,329.63,392,523.25,659.25].forEach((f,i)=>note(f,i*.22,2,'sine',.05));break;
  }}catch(e){}
}

// ───────────────────────────────────────────────────────────────────────────
//  INPUT · keyboard, touch, UI wiring, main loop
// ───────────────────────────────────────────────────────────────────────────
const vkeys={up:false,down:false,left:false,right:false,run:false};
let hintTick=0,hudTick=0;
function updatePlayer(dt){
 if(isBlocked())return;
 let dx=0,dy=0;if(keys.KeyW||keys.ArrowUp||vkeys.up)dy-=1;if(keys.KeyS||keys.ArrowDown||vkeys.down)dy+=1;if(keys.KeyA||keys.ArrowLeft||vkeys.left)dx-=1;if(keys.KeyD||keys.ArrowRight||vkeys.right)dx+=1;
 if(!dx&&!dy)return;const len=Math.hypot(dx,dy);dx/=len;dy/=len;const running=!!(keys.ShiftLeft||keys.ShiftRight||vkeys.run);let sp=running?208:128;if(state.horse)sp*=1.2;if(region==='underground')sp*=.92;
 state.x=clamp(state.x+dx*sp*dt,52,1168);state.y=clamp(state.y+dy*sp*dt,92,812);state.walkPhase=(state.walkPhase||0)+dt*(running?14:8);state.moving=dt;state.lastDx=dx;state.lastDy=dy;
}
function ensureSpecialDom(){
 const shell=$('game-shell');
 const p=document.createElement('div');p.className='overlay';p.id='puzzle';p.innerHTML='<div class="modal-card puzzle-card"><button class="modal-close" data-puzzle-close aria-label="Close puzzle">×</button><div class="eyebrow">ANCIENT MECHANISM</div><h2 class="puzzle-title"></h2><p class="puzzle-copy"></p><div class="puzzle-dials"></div><div class="puzzle-msg"></div><div class="puzzle-foot"><button class="outline-button" data-puzzle-close>STEP AWAY</button><button class="gold-button" id="puzzle-solve">ALIGN THE STARS</button></div></div>';shell.appendChild(p);
 const e=document.createElement('div');e.className='overlay';e.id='ending';shell.appendChild(e);
 $('puzzle').addEventListener('click',ev=>{if(ev.target.closest('[data-puzzle-close]')){closePuzzle();return}const d=ev.target.closest('[data-dial]');if(d&&puzzle){const i=+d.dataset.dial;puzzle.cur[i]=(puzzle.cur[i]+1)%4;puzzle.msg='The bronze star turns with a low, patient ring.';playSfx('page');renderPuzzle();return}if(ev.target.closest('#puzzle-solve'))solvePuzzleAttempt()});
 if(hasSave()){let roman='I';try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));roman=CHAPTERS[s.state.chapter||0].roman}catch(err){}const b=document.createElement('button');b.id='continue-button';b.className='continue-button';b.innerHTML='<span>CONTINUE SAVED JOURNEY · CHAPTER '+roman+'</span><b>→</b>';const begin=$('begin-button');begin.parentNode.insertBefore(b,begin.nextSibling);b.addEventListener('click',continueSavedGame)}
}
function beginNewGame(){
 Object.assign(state,newState());activeMission=0;trackedSide=-1;sideMissions.forEach(s=>s.done=false);relicDefs.forEach(r=>r.found=false);interactables[0].done=false;quality='High';applyQuality();applyLanguage();enterChapter(0,true);showChapterCard(0);updateHud();
}
function continueSavedGame(){initAudio();$('game-shell').classList.remove('prestart');$('start-screen').classList.add('dismissed');if(loadGame()){playing=true;gameStarted=true;cardOpen=false;setToast('JOURNEY CONTINUED · CHAPTER '+CHAPTERS[state.chapter].roman);playSfx('chapter')}else beginNewGame()}
function init(){
 $('game-shell').classList.add('prestart');ensureSpecialDom();
 $('begin-button').addEventListener('click',()=>{initAudio();$('game-shell').classList.remove('prestart');$('start-screen').classList.add('dismissed');beginNewGame()});
 $('chapter-continue').addEventListener('click',dismissChapterCard);
 $('close-dialogue').addEventListener('click',()=>closeDialogue(false));
 $('journal-button').addEventListener('click',()=>{if(endingOpen||puzzleOpen||cardOpen||dialogueOpen)return;if($('journal').classList.contains('open'))closeModal('journal');else openJournal()});
 $('settings-button').addEventListener('click',toggleSettings);
 document.querySelectorAll('.modal-close').forEach(b=>b.addEventListener('click',()=>closeAllModals()));
 document.querySelectorAll('.overlay').forEach(o=>o.addEventListener('mousedown',ev=>{if(ev.target!==o)return;if(o.id==='ending'||o.id==='puzzle')return;o.classList.remove('open');modalOpen=false}));
 document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>renderJournal(b.dataset.tab)));
 $('journal-content').addEventListener('click',ev=>{const b=ev.target.closest('[data-track]');if(b)trackSide(+b.dataset.track)});
 $('quality').addEventListener('change',ev=>{state.quality=ev.target.value;applyQuality();saveGame(true);setToast('GRAPHICS · '+state.quality.toUpperCase())});
 $('language').addEventListener('change',ev=>{state.language=ev.target.value;applyLanguage();saveGame(true);setToast(state.language==='اردو'?'زبان: اردو':'LANGUAGE · ENGLISH')});
 $('sound-toggle').addEventListener('click',()=>{audioOn=!audioOn;if(audioOn)initAudio();if(masterGain)masterGain.gain.value=audioOn?.32:0;$('sound-toggle').classList.toggle('on',audioOn);$('sound-toggle').textContent=audioOn?'ON':'OFF'});
 $('save-button').addEventListener('click',()=>{saveGame(false);const b=$('save-button');b.textContent='SAVED ✓';setTimeout(()=>b.textContent='SAVE NOW',1200)});
 addEventListener('keydown',ev=>{
  const code=ev.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(code))ev.preventDefault();if(ev.repeat)return;keys[code]=true;
  if(code==='KeyE')handleInteraction();else if(code==='KeyJ')toggleJournal();else if(code==='Space')doStrike();
  else if(code==='Escape'){if(puzzleOpen)closePuzzle();else if(dialogueOpen)closeDialogue(false);else if(modalOpen)closeAllModals()}
 });
 addEventListener('keyup',ev=>{keys[ev.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
 // touch controls
 const tc=$('touch-controls');if(tc){if((navigator.maxTouchPoints||0)>0||matchMedia('(pointer:coarse)').matches)tc.classList.add('show');tc.querySelectorAll('[data-dir]').forEach(b=>{const dir=b.dataset.dir;const on=e=>{e.preventDefault();vkeys[dir]=true};const off=e=>{e.preventDefault();vkeys[dir]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)});$('touch-interact').addEventListener('pointerdown',e=>{e.preventDefault();handleInteraction()})}
 addEventListener('beforeunload',()=>{if(gameStarted)saveGame(true)});
 applyQuality();applyLanguage();updateHud();drawMinimap();requestAnimationFrame(frame);
}
function frame(ts){
 const dt=Math.min(.05,last?(ts-last)/1000:0);last=ts;clock+=dt;
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('show')}
 if(strikeTimer>0)strikeTimer=Math.max(0,strikeTimer-dt);
 if(playing&&!isBlocked()){timeOfDay=(timeOfDay+dt*0.018)%24;updatePlayer(dt)}
 drawWorld();
 minimapTick+=dt;if(minimapTick>.09){minimapTick=0;drawMinimap()}
 hudTick+=dt;if(hudTick>.09){hudTick=0;if(playing)updateDynamicHud()}
 requestAnimationFrame(frame);
}
// ───────────────────────────────────────────────────────────────────────────
//  ART PASS · painterly light, layered architecture and living characters
// ───────────────────────────────────────────────────────────────────────────
function shadeColor(hex,amt){const n=parseInt(hex.slice(1),16);let r=(n>>16)+amt,g=(n>>8&255)+amt,b=(n&255)+amt;r=clamp(r,0,255);g=clamp(g,0,255);b=clamp(b,0,255);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
function drawGround(){
 let g=ctx.createLinearGradient(-100,-100,1100,900);g.addColorStop(0,'#8a7254');g.addColorStop(.4,'#7e684c');g.addColorStop(1,'#66533e');ctx.fillStyle=g;ctx.fillRect(-1400,-1200,4200,3200);
 // warm paving stones and dusty earth
 for(let y=-650;y<1120;y+=38)for(let x=-650;x<1480;x+=44){const r=rng(x*2+y);if(r>.32){ctx.fillStyle=r>.88?'#d3ae77':r>.66?'#a4855d':r>.5?'#987b57':'#6d5941';ctx.globalAlpha=.10+r*.11;ctx.fillRect(x+((y/38|0)%2)*16,y,40,34);ctx.globalAlpha=1}if(r>.982){ctx.fillStyle='#d8b986';ctx.globalAlpha=.4;ctx.fillRect(x+12,y+17,2,2);ctx.globalAlpha=1}}
 // distant walls and watchtowers on the horizon of the round city
 ctx.save();ctx.globalAlpha=.58;
 ctx.fillStyle='#6e5a45';ctx.fillRect(90,158,1050,26);ctx.fillStyle='#a78a66';ctx.fillRect(90,150,1050,9);
 for(let i=0;i<38;i++){ctx.fillStyle='#b89a72';ctx.fillRect(100+i*28,142,13,10)}
 for(const tx of [140,430,700,960,1100]){let th=70+(tx%3)*14;ctx.fillStyle='#6f5b46';ctx.fillRect(tx-18,158-th,36,th);ctx.fillStyle='#9f8462';ctx.fillRect(tx-22,158-th,44,8);ctx.beginPath();ctx.ellipse(tx,158-th,22,15,0,Math.PI,Math.PI*2);ctx.fillStyle='#b99a70';ctx.fill();ctx.fillRect(tx-1,158-th-30,2,16);ctx.fillStyle='#5c4a38';for(let k=0;k<3;k++)ctx.fillRect(tx-10+k*8,158-th+30,4,8)}
 ctx.restore();
 // ancient limestone road winding across the city
 const roadPath=()=>{ctx.beginPath();ctx.moveTo(172,514);ctx.bezierCurveTo(360,438,470,524,625,484);ctx.bezierCurveTo(760,454,820,504,1026,448);ctx.lineTo(1014,530);ctx.bezierCurveTo(842,580,744,520,620,545);ctx.bezierCurveTo(470,580,343,502,180,578);ctx.closePath()};
 roadPath();ctx.strokeStyle='#927956';ctx.lineWidth=8;ctx.lineJoin='round';ctx.stroke();roadPath();g=ctx.createLinearGradient(200,480,1000,560);g.addColorStop(0,'#c0a273');g.addColorStop(.5,'#d4b584');g.addColorStop(1,'#b29264');ctx.fillStyle=g;ctx.fill();
 // paving lines on the main road
 ctx.save();roadPath();ctx.clip();ctx.strokeStyle='rgba(92,68,44,.28)';ctx.lineWidth=1.2;for(let k=0;k<14;k++){ctx.beginPath();ctx.moveTo(200+k*60,490+Math.sin(k)*10);ctx.lineTo(190+k*60,560+Math.sin(k)*10);ctx.stroke()}ctx.strokeStyle='rgba(255,235,193,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(190,532);ctx.bezierCurveTo(360,462,470,548,625,508);ctx.bezierCurveTo(760,478,820,526,1018,476);ctx.stroke();ctx.restore();
 // bazaar crossway
 ctx.fillStyle='#b29466';ctx.beginPath();ctx.moveTo(575,245);ctx.lineTo(680,205);ctx.lineTo(1080,622);ctx.lineTo(1008,672);ctx.closePath();ctx.fill();ctx.globalAlpha=.28;for(let k=0;k<10;k++){ctx.fillStyle=k%2?'#5d4b36':'#ead0a0';ctx.fillRect(646+k*42,324+k*32,28,6)}ctx.globalAlpha=1;
 // Tigris river on the eastern edge
 g=ctx.createLinearGradient(1060,0,1260,0);g.addColorStop(0,'#3e5854');g.addColorStop(.28,'#3f7774');g.addColorStop(.68,'#2f6667');g.addColorStop(1,'#233f44');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(1120,-100);ctx.bezierCurveTo(1080,120,1170,280,1115,480);ctx.bezierCurveTo(1060,680,1170,880,1105,1070);ctx.lineTo(1360,1100);ctx.lineTo(1360,-100);ctx.closePath();ctx.fill();
 ctx.save();ctx.globalAlpha=.32;ctx.strokeStyle='#d6c79e';ctx.lineWidth=2;for(let i=0;i<21;i++){let y=-30+i*55,x=1150+(i%3)*26;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+26,y+8,x+42,y-7,x+68,y+3);ctx.stroke()}ctx.globalAlpha=.4;ctx.fillStyle='#f0c279';for(let i=0;i<15;i++){let y=420+rng(i)*380,x=1120+rng(i+9)*90;ctx.fillRect(x,y,24+rng(i+3)*30,2)}ctx.restore();
 // the old bridge with reflection
 ctx.fillStyle='rgba(15,30,32,.35)';ctx.beginPath();ctx.ellipse(1070,505,80,26,-.28,0,7);ctx.fill();
 poly(ctx,[[1006,460],[1102,428],[1138,500],[1041,534]],'#9e8158','#e1c694',2.5);for(let i=0;i<5;i++){let t=i/4;let x=1018+t*92,y=463-t*27;ctx.fillStyle='#f3dfb7';ctx.beginPath();ctx.ellipse(x,y,6,2.6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(77,53,32,.5)';ctx.lineWidth=1.2;ctx.stroke();ctx.beginPath();ctx.moveTo(x-1,y-2);ctx.lineTo(x-1,y-11);ctx.stroke()}ctx.strokeStyle='rgba(78,55,34,.45)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(1012,452);ctx.lineTo(1104,423);ctx.stroke();
 // courtyard mosaic near the house of al-Farooq
 ctx.save();ctx.translate(466,512);ctx.globalAlpha=.6;ctx.strokeStyle='#c9a66e';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,44,23,0,0,7);ctx.stroke();ctx.strokeStyle='#8b5c47';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,0,32,16,0,0,7);ctx.stroke();ctx.fillStyle='rgba(53,107,108,.5)';ctx.beginPath();ctx.ellipse(0,0,12,6,0,0,7);ctx.fill();ctx.fillStyle='rgba(240,212,161,.5)';ctx.beginPath();ctx.arc(0,-2,2,0,7);ctx.fill();ctx.restore();
 // scattered myrtle and wildflowers
 for(let i=0;i<260;i++){let x=rng(i+80)*1250-20,y=rng(i+1280)*900-40;if(rng(i+480)>.68){ctx.fillStyle=i%5===0?'#a55a42':i%3===0?'#4f6347':'#5c734f';ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(x,y,2+rng(i)*4,1.6,0,0,7);ctx.fill();if(i%7===0){ctx.fillStyle='#e0b16f';ctx.fillRect(x,y-2,2,2)}ctx.globalAlpha=1}}
}
function drawDome(cx,by,rx,ry,pal){
 ctx.save();
 ctx.fillStyle='rgba(30,20,12,.25)';ctx.beginPath();ctx.ellipse(cx+8,by+3,rx*.95,ry*.38,0,0,7);ctx.fill();
 // drum
 let gg=ctx.createLinearGradient(cx-rx,0,cx+rx,0);gg.addColorStop(0,pal.light);gg.addColorStop(.55,pal.mid);gg.addColorStop(1,pal.dark);ctx.fillStyle=gg;ctx.fillRect(cx-rx*.92,by-ry*.66,rx*1.84,ry*.72);
 ctx.fillStyle='rgba(50,32,20,.32)';for(let i=0;i<5;i++)ctx.fillRect(cx-rx*.8+i*rx*.4,by-ry*.6,rx*.13,ry*.5);
 ctx.fillStyle=pal.rim;ctx.fillRect(cx-rx,by-ry*.72,rx*2,ry*.16);
 // onion dome
 const dg=ctx.createLinearGradient(cx-rx,by-ry*1.8,cx+rx,by-ry*.5);dg.addColorStop(0,pal.light);dg.addColorStop(.35,pal.dome);dg.addColorStop(.75,pal.dome);dg.addColorStop(1,pal.dark);ctx.fillStyle=dg;ctx.beginPath();ctx.moveTo(cx-rx,by-ry*.62);ctx.bezierCurveTo(cx-rx*1.16,by-ry*1.32,cx-rx*.62,by-ry*1.62,cx,by-ry*1.86);ctx.bezierCurveTo(cx+rx*.62,by-ry*1.62,cx+rx*1.16,by-ry*1.32,cx+rx,by-ry*.62);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(60,40,23,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-rx,by-ry*.62);ctx.bezierCurveTo(cx-rx*.9,by-ry*1.1,cx-rx*.35,by-ry*1.45,cx,by-ry*1.86);ctx.bezierCurveTo(cx+rx*.35,by-ry*1.45,cx+rx*.9,by-ry*1.1,cx+rx,by-ry*.62);ctx.stroke();
 ctx.strokeStyle='rgba(255,246,220,.25)';ctx.lineWidth=1.2;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(cx+i*rx*.25,by-ry*1.78+Math.abs(i)*ry*.16);ctx.quadraticCurveTo(cx+i*rx*.75,by-ry*1.15,cx+i*rx*.92,by-ry*.64);ctx.stroke()}
 ctx.fillStyle=pal.rim;ctx.beginPath();ctx.ellipse(cx,by-ry*1.84,rx*.22,ry*.12,0,0,7);ctx.fill();ctx.fillRect(cx-1.5,by-ry*2.35,3,ry*.55);ctx.fillStyle='#f2d28f';ctx.beginPath();ctx.arc(cx,by-ry*2.42,3,0,7);ctx.fill();
 ctx.restore();
}
function drawMinaret(x,baseY,ht,pal,seed=1){
 ctx.save();
 ctx.fillStyle='rgba(28,19,12,.3)';ctx.beginPath();ctx.ellipse(x+12,baseY+2,22,8,0,0,7);ctx.fill();
 let g=ctx.createLinearGradient(x-12,0,x+12,0);g.addColorStop(0,pal.light);g.addColorStop(.5,pal.mid);g.addColorStop(1,pal.dark);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-10,baseY);ctx.lineTo(x-7,baseY-ht);ctx.lineTo(x+7,baseY-ht);ctx.lineTo(x+10,baseY);ctx.closePath();ctx.fill();
 ctx.fillStyle=pal.rim;ctx.fillRect(x-13,baseY-ht*.38,26,4);ctx.fillRect(x-11,baseY-ht*.72,22,4);ctx.fillStyle=pal.dark;ctx.fillRect(x-12,baseY-ht*.39,24,7);ctx.fillRect(x-10,baseY-ht*.73,20,6);
 ctx.strokeStyle='rgba(55,36,20,.3)';ctx.lineWidth=1;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(x-8+i*4,baseY-8);ctx.lineTo(x-6+i*3.4,baseY-ht+8);ctx.stroke()}
 ctx.fillStyle='#2e2620';ctx.beginPath();ctx.arc(x,baseY-ht*.55,2.6,0,7);ctx.fill();ctx.fillStyle='rgba(244,190,96,.55)';ctx.beginPath();ctx.arc(x,baseY-ht*.55,1.5,0,7);ctx.fill();
 ctx.fillStyle=pal.dome;ctx.beginPath();ctx.moveTo(x-9,baseY-ht);ctx.quadraticCurveTo(x-6,baseY-ht-13,x,baseY-ht-23);ctx.quadraticCurveTo(x+6,baseY-ht-13,x+9,baseY-ht);ctx.closePath();ctx.fill();ctx.fillStyle=pal.rim;ctx.fillRect(x-1,baseY-ht-33,2,12);ctx.beginPath();ctx.arc(x,baseY-ht-34,2.6,0,7);ctx.fill();
 ctx.restore();
}
const BUILDING_PALETTES=[
 {front:'#c39a6b',light:'#e8c796',mid:'#cfa97a',side:'#8a6849',roof:'#d9b88b',top:'#eccfa4',rim:'#f3ddb8',dark:'#6e5038',trim:'#6f5038',accent:'#2f6d72',dome:'#2e6f77',win:'#3a2c24'},
 {front:'#b9886a',light:'#e6bf99',mid:'#c99a79',side:'#855f4a',roof:'#d5b18c',top:'#edd0ad',rim:'#f2dcbd',dark:'#6b4a3c',trim:'#6c4b3c',accent:'#a24d39',dome:'#b37c51',win:'#382822'},
 {front:'#cdb790',light:'#f1ddb8',mid:'#dcc39b',side:'#948069',roof:'#e0cba6',top:'#f4e3c1',rim:'#fbf0d7',dark:'#7d6953',trim:'#7e6a53',accent:'#376d72',dome:'#3c7a7e',win:'#3b2e26'},
 {front:'#bb975f',light:'#e8c58d',mid:'#d3ad77',side:'#866843',roof:'#d7b279',top:'#eecd95',rim:'#f6dda8',dark:'#705237',trim:'#715438',accent:'#873f32',dome:'#c08e4e',win:'#3c2b1e'},
 {front:'#c8a37e',light:'#efd1ac',mid:'#dab994',side:'#91735b',roof:'#dec19f',top:'#f1d8b7',rim:'#f8e6ca',dark:'#79604d',trim:'#7b604c',accent:'#426e6a',dome:'#3e7777',win:'#372923'}
];
function drawWindow(x,y,w,h,glass,trim){
 ctx.fillStyle=trim;ctx.beginPath();ctx.roundRect(x-1.5,y-1.5,w+3,h+3,[w/2,w/2,1,1]);ctx.fill();
 let g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,glass);g.addColorStop(1,shadeColor(glass,18));ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,w,h,[w/2,w/2,1,1]);ctx.fill();
 ctx.fillStyle='rgba(244,196,112,.5)';ctx.fillRect(x+1,y+h*.48,w-2,h*.22);ctx.fillStyle='rgba(20,14,11,.55)';ctx.fillRect(x+w/2-.6,y,w*0.12,h);
}
function drawBuilding(b){
 if(drawSpecialBuilding(b))return;
 const{x,y,w,d,h,type,seed}=b;
 let pal=BUILDING_PALETTES[seed%BUILDING_PALETTES.length];
 if(type==='mosque'||type==='palace')pal=BUILDING_PALETTES[2];else if(type==='market')pal=BUILDING_PALETTES[seed%2?1:3];else if(type==='tower')pal=BUILDING_PALETTES[0];
 const dx=22,dt=14;
 ctx.save();
 // deep, soft cast shadow toward the lower-left
 ctx.fillStyle='rgba(20,13,8,.30)';ctx.beginPath();ctx.ellipse(x+w*.38,y+d*.68,w*.86,d*.5,0,0,7);ctx.fill();ctx.fillStyle='rgba(20,13,8,.18)';ctx.beginPath();ctx.ellipse(x+w*.56,y+d*.72,w*.64,d*.35,0,0,7);ctx.fill();
 // right-hand shaded wall
 let sg=ctx.createLinearGradient(x+w,y-dt,x+w+dx,y+d);sg.addColorStop(0,shadeColor(pal.side,14));sg.addColorStop(1,shadeColor(pal.side,-18));ctx.fillStyle=sg;ctx.beginPath();ctx.moveTo(x+w,y);ctx.lineTo(x+w+dx,y-dt);ctx.lineTo(x+w+dx,y+d-dt);ctx.lineTo(x+w,y+d);ctx.closePath();ctx.fill();
 // side-wall windows
 const sideRows=Math.max(1,Math.floor(d/30));for(let k=0;k<sideRows;k++){const wy=y+16+k*(d-26)/sideRows;ctx.fillStyle=pal.win;ctx.beginPath();ctx.moveTo(x+w+6,wy-3);ctx.lineTo(x+w+14,wy-8);ctx.lineTo(x+w+14,wy-8+12);ctx.lineTo(x+w+6,wy+14);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(244,196,112,.34)';ctx.beginPath();ctx.moveTo(x+w+8,wy+3);ctx.lineTo(x+w+12,wy);ctx.lineTo(x+w+12,wy+5);ctx.lineTo(x+w+8,wy+8);ctx.closePath();ctx.fill()}
 // front wall with warm vertical gradient
 let fg=ctx.createLinearGradient(0,y,0,y+d);fg.addColorStop(0,shadeColor(pal.front,12));fg.addColorStop(.55,pal.front);fg.addColorStop(1,shadeColor(pal.front,-20));ctx.fillStyle=fg;ctx.fillRect(x,y,w,d);
 // plaster band across top and subtle brick courses
 ctx.fillStyle='rgba(255,238,205,.22)';ctx.fillRect(x,y,w,4);ctx.fillStyle='rgba(61,40,24,.18)';ctx.fillRect(x,y+4,w,2);
 ctx.strokeStyle='rgba(64,42,26,.13)';ctx.lineWidth=1;for(let k=1;k*13<d;k++){ctx.beginPath();ctx.moveTo(x,y+k*13);ctx.lineTo(x+w,y+k*13);ctx.stroke()}
 for(let k=0;k<Math.floor(w/24);k++){let bx=x+((k*29+seed*7)%w);ctx.fillStyle='rgba(255,236,202,.10)';ctx.fillRect(bx,y+8+((k*17)%Math.max(1,d-22)),10,6);ctx.fillStyle='rgba(55,35,20,.08)';ctx.fillRect(bx+3,y+11+((k*17)%Math.max(1,d-22)),12,4)}
 // roof terrace (top face)
 let tg=ctx.createLinearGradient(x+dx,y-dt,x+w+dx,y);tg.addColorStop(0,pal.top);tg.addColorStop(.6,pal.roof);tg.addColorStop(1,shadeColor(pal.roof,-10));ctx.fillStyle=tg;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y-dt);ctx.lineTo(x+w+dx,y-dt);ctx.lineTo(x+w,y);ctx.closePath();ctx.fill();
 poly(ctx,[[x+6,y-3],[x+dx+6,y-dt+2],[x+w+dx-8,y-dt+2],[x+w-8,y-3]],'rgba(255,241,213,.18)');
 ctx.strokeStyle='rgba(73,48,29,.5)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w+dx,y-dt);ctx.lineTo(x+dx,y-dt);ctx.lineTo(x,y);ctx.stroke();
 // low parapet along the roof edge
 ctx.fillStyle=pal.rim;ctx.fillRect(x+2,y-5,w-4,5);ctx.fillStyle='rgba(82,55,34,.35)';for(let i=0;i<Math.floor(w/18);i++){ctx.fillRect(x+8+i*18,y-7,7,3)}
 // windows & a central arched door on the street wall
 const rows=d>64?2:1;const cols=Math.max(1,Math.floor((w-18)/42));
 const doorW=Math.min(20,w*.19),doorX=x+w*.5-doorW/2,doorH=Math.min(27,d*.34);
 for(let r=0;r<rows;r++){const wy=rows===1?y+d-doorH-11:y+18+r*(d-doorH-20)/(rows-1);for(let c=0;c<cols;c++){const wx=x+13+c*(w-30)/cols+(w/cols-11)*.2;if(wy>y+d-doorH-8&&Math.abs(wx+5-(doorX+doorW/2))<doorW*.78)continue;drawWindow(wx,wy,8,Math.min(13,doorH*.55),pal.win,pal.trim);ctx.fillStyle=pal.trim;if((c+seed)%2===0){ctx.fillRect(wx-4,wy+2,2,9);ctx.fillRect(wx+10,wy+2,2,9)}}}
 ctx.fillStyle=pal.trim;ctx.beginPath();ctx.roundRect(doorX-2.5,y+d-doorH-1.5,doorW+5,doorH+1.5,[doorW/2,doorW/2,0,0]);ctx.fill();
 let dg=ctx.createLinearGradient(doorX,0,doorX+doorW,0);dg.addColorStop(0,'#4b3424');dg.addColorStop(.55,'#2b1d15');dg.addColorStop(1,'#1d1410');ctx.fillStyle=dg;ctx.beginPath();ctx.roundRect(doorX,y+d-doorH,doorW,doorH,[doorW/2,doorW/2,0,0]);ctx.fill();ctx.strokeStyle='rgba(203,162,96,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(doorX+doorW/2,y+d-doorH+3);ctx.lineTo(doorX+doorW/2,y+d);ctx.stroke();ctx.fillStyle='#d9b472';ctx.beginPath();ctx.arc(doorX+doorW*.27,y+d-doorH*.46,1.4,0,7);ctx.fill();ctx.beginPath();ctx.arc(doorX+doorW*.73,y+d-doorH*.46,1.4,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,211,137,.19)';ctx.beginPath();ctx.ellipse(doorX+doorW/2,y+d-doorH*.42,doorW*.95,doorH*.5,0,0,7);ctx.fill();
 // brass lamp over the door
 ctx.fillStyle=pal.trim;ctx.fillRect(doorX+doorW/2-1,y+d-doorH-9,2,6);ctx.fillStyle='#f3c36d';ctx.beginPath();ctx.arc(doorX+doorW/2,y+d-doorH-3,2.6,0,7);ctx.fill();ctx.fillStyle='rgba(255,190,92,.22)';ctx.beginPath();ctx.arc(doorX+doorW/2,y+d-doorH-3,10,0,7);ctx.fill();
 // roof architecture by building type
 if(type==='palace'){
  const cx=x+w*.5,ry=y-dt-15;
  drawDome(cx,ry+6,w*.26,h*.42,pal);drawDome(x+w*.19,ry+4,w*.1,h*.24,pal);drawDome(x+w*.81,ry+4,w*.1,h*.24,pal);
  ctx.strokeStyle='rgba(252,231,190,.7)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x+6,y-6);ctx.lineTo(x+w-6,y-6);ctx.stroke();
  ctx.fillStyle=pal.accent;for(const fx of [x+8,x+w-18]){ctx.fillRect(fx,y-dt-36,2,26);poly(ctx,[[fx+2,y-dt-36],[fx+15,y-dt-33],[fx+2,y-dt-26]],pal.accent)}
 } else if(type==='mosque'){
  const cx=x+w*.46,ry=y-dt-14;drawDome(cx,ry+8,w*.27,h*.55,pal);drawDome(x+w*.14,ry+6,w*.09,h*.26,pal);drawDome(x+w*.78,ry+6,w*.09,h*.26,pal);
  drawMinaret(x+w*.9,y-dt+2,92,pal,seed);
  ctx.fillStyle='rgba(255,246,220,.2)';ctx.fillRect(x+8,y+d-4,w-16,3);
 } else if(type==='tower'){
  const cx=x+w*.5;ctx.fillStyle=pal.front;ctx.fillRect(x+w*.28,y-dt-38,w*.46,42);ctx.fillStyle=pal.side;ctx.fillRect(x+w*.74,y-dt-38,10,42);poly(ctx,[[x+w*.22,y-dt-38],[x+w*.5,y-dt-62],[x+w*.8,y-dt-38]],pal.roof,pal.trim,1);for(let k=0;k<3;k++){ctx.fillStyle=pal.win;ctx.beginPath();ctx.roundRect(x+w*.34+k*w*.11,y-dt-30,6,11,[3,3,1,1]);ctx.fill();ctx.fillStyle='rgba(244,196,112,.45)';ctx.fillRect(x+w*.34+k*w*.11+1,y-dt-24,4,4)}ctx.fillStyle=pal.rim;ctx.fillRect(x+w*.24,y-dt-41,w*.55,4);
  ctx.fillStyle='#b08f58';ctx.beginPath();ctx.arc(x+w*.5,y-dt-3,2.2,0,7);ctx.fill();
 } else if(type==='market'){
  // striped cloth awnings spilling over the front of the souk
  const cols=[pal.accent,'#e3c38f','#3d7575','#d9b675'];const n=3;
  for(let k=0;k<n;k++){const ax=x+4+k*(w-8)/n,aw=(w-8)/n-3,ay=y+d-6-(k%2)*4;poly(ctx,[[ax,ay-16],[ax+aw*.5,ay-25],[ax+aw,ay-16],[ax+aw-2,ay],[ax+2,ay]],[cols[k%4],'#ead1a2'][k%2],null);ctx.strokeStyle='rgba(37,24,15,.25)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ax+aw*.5,ay-25);ctx.lineTo(ax+aw*.5,ay);ctx.stroke();ctx.fillStyle='rgba(255,239,208,.4)';ctx.fillRect(ax+aw*.46,ay-24,aw*.08,20)}
  poly(ctx,[[x+w*.2,y-dt-6],[x+w*.34,y-dt-34],[x+w*.52,y-dt-34],[x+w*.46,y-dt-6]],'#ded1b5','#8d7456',1);poly(ctx,[[x+w*.52,y-dt-34],[x+w*.72,y-dt-34],[x+w*.62,y-dt-6],[x+w*.46,y-dt-6]],'#b06043','#7e4631',1);ctx.strokeStyle='rgba(255,236,200,.5)';ctx.beginPath();ctx.moveTo(x+w*.3,y-dt-20);ctx.lineTo(x+w*.65,y-dt-20);ctx.stroke();
  ctx.fillStyle='#4a3325';for(let k=0;k<4;k++){ctx.fillRect(x+12+k*(w-24)/4,y+d+2,12,7)}
 } else {
  const cx=x+w*.5;if(seed%3===0){drawDome(cx,y-dt-3,w*.17,h*.22,pal)}else if(seed%3===1){ctx.fillStyle=pal.accent;ctx.fillRect(x+w*.68,y-dt-18,2.2,22);poly(ctx,[[x+w*.68+2.2,y-dt-18],[x+w*.68+16+Math.sin(clock*2+seed)*2,y-dt-15],[x+w*.68+2.2,y-dt-8]],pal.accent)}
  // rooftop rug airing in the sun
  if(seed%2===1){poly(ctx,[[x+w*.27,y-dt+5],[x+w*.38,y-dt-22],[x+w*.55,y-dt-22],[x+w*.46,y-dt+5]],seed%4===1?'#9b3f37':'#365f69');ctx.strokeStyle='rgba(246,222,174,.6)';ctx.lineWidth=1;ctx.strokeRect(x+w*.34,y-dt-15,w*.1,6)}
 }
 // a little moss and sun at the feet of the wall
 ctx.fillStyle='rgba(50,66,42,.25)';for(let k=0;k<4;k++){ctx.beginPath();ctx.ellipse(x+6+k*w*.28,y+d-1,7,2.5,0,0,7);ctx.fill()}
 ctx.restore();
}
function drawHuman(x,y,kind,color,player=false){
 ctx.save();ctx.translate(x,y);
 // grounding shadow and the player's guiding ring
 ctx.fillStyle='rgba(18,12,8,.38)';ctx.beginPath();ctx.ellipse(1,7,player?15:12,player?8:6.4,0,0,7);ctx.fill();
 if(player){ctx.strokeStyle='rgba(244,208,148,.5)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,7,17,9,0,0,7);ctx.stroke();ctx.strokeStyle='rgba(244,208,148,.16)';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,7,17,9,0,0,7);ctx.stroke()}
 // boots
 ctx.fillStyle='#2a1c14';ctx.fillRect(-5,2,4.4,8);ctx.fillRect(2,2,4.4,8);
 // long outer robe, lit from the upper-left
 let rg=ctx.createLinearGradient(-11,-22,10,7);const robe=player?'#302e36':color;rg.addColorStop(0,player?'#56515d':shadeColor(color,30));rg.addColorStop(.5,robe);rg.addColorStop(1,shadeColor(robe,-26));
 ctx.fillStyle=rg;ctx.beginPath();ctx.moveTo(-9,-1);ctx.quadraticCurveTo(-13,-13,-8,-20);ctx.lineTo(8,-20);ctx.quadraticCurveTo(13,-13,9,-1);ctx.lineTo(12,6);ctx.quadraticCurveTo(0,11,-12,6);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(16,11,9,.55)';ctx.lineWidth=1;ctx.stroke();
 // front fold highlights
 ctx.strokeStyle=player?'rgba(224,196,144,.42)':'rgba(246,226,188,.26)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-4,-17);ctx.quadraticCurveTo(-6,-6,-6,6);ctx.stroke();ctx.beginPath();ctx.moveTo(4,-16);ctx.quadraticCurveTo(5,-5,6,5);ctx.stroke();
 // scarf ends / sleeves
 ctx.fillStyle=player?'#6e3c31':shadeColor(color,22);ctx.beginPath();ctx.moveTo(-8,-19);ctx.lineTo(-13,-8);ctx.lineTo(-9,-5);ctx.lineTo(-5,-18);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(8,-19);ctx.lineTo(13,-10);ctx.lineTo(10,-6);ctx.lineTo(5,-18);ctx.closePath();ctx.fill();
 // belt / leather armour
 ctx.fillStyle=player?'#17161a':'#38281c';ctx.fillRect(-9,-6,18,4);ctx.fillStyle=player?'#d7ae63':'#a78655';ctx.fillRect(-2,-6,4,4);
 if(player){ctx.fillStyle='#8e3c30';ctx.beginPath();ctx.moveTo(-8,-19);ctx.lineTo(-2,-19);ctx.lineTo(7,-6);ctx.lineTo(2,-6);ctx.closePath();ctx.fill();ctx.fillStyle='#d3ab64';ctx.beginPath();ctx.arc(7,-14,1.7,0,7);ctx.fill()}
 // shoulder mantle (leather for Zayn)
 ctx.fillStyle=player?'#5d4434':kind==='guard'?'#4e4f3d':kind==='scholar'?'#b5a27b':shadeColor(color,30);ctx.beginPath();ctx.ellipse(0,-19,10,4.6,0,0,Math.PI);ctx.fill();
 // head, skin and shadowed side
 ctx.fillStyle='#d4a171';ctx.beginPath();ctx.ellipse(-.5,-24,5.6,6.1,0,0,7);ctx.fill();ctx.fillStyle='rgba(78,44,28,.28)';ctx.beginPath();ctx.ellipse(2.6,-23.5,2.8,5.6,0,0,7);ctx.fill();
 // eyes and beard
 ctx.fillStyle='#2a1b14';ctx.fillRect(-2.7,-25,1.4,1.1);ctx.fillRect(.9,-25,1.4,1.1);ctx.beginPath();ctx.ellipse(-.2,-20.2,4.1,3,0,0,Math.PI);ctx.fill();
 // headwear
 if(player){ctx.fillStyle='#26252d';ctx.beginPath();ctx.ellipse(0,-26.3,7,4.8,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-7,-26.5,14,3);ctx.fillStyle='#d4ab64';ctx.fillRect(-6.5,-28.2,13,1.6);ctx.fillStyle='rgba(255,240,207,.26)';ctx.beginPath();ctx.ellipse(-3,-29.3,3,1.4,-.2,0,7);ctx.fill();poly(ctx,[[5.5,-27],[13,-22+Math.sin(clock*1.6)*1.2],[7,-19]],'#26252d');}
 else if(kind==='scholar'){ctx.fillStyle='#e3d2aa';ctx.beginPath();ctx.ellipse(0,-29,8,3.8,0,0,7);ctx.fill();ctx.fillStyle='#c0a26c';ctx.fillRect(-7,-28,14,1.5)}
 else if(kind==='guard'){ctx.fillStyle='#7f7b6c';ctx.beginPath();ctx.ellipse(0,-27,6.5,4.2,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#a59d86';ctx.fillRect(-6,-27,12,1.8);ctx.beginPath();ctx.arc(0,-30,1.8,0,7);ctx.fill()}
 else if(kind==='ally'){ctx.fillStyle='#3c3028';ctx.beginPath();ctx.ellipse(0,-26.5,6.8,4.2,0,Math.PI,Math.PI*2);ctx.fill();poly(ctx,[[4,-27],[12,-21+Math.sin(clock*1.8+x)*1.2],[6,-18]],'#3c3028');ctx.fillStyle='#b4743f';ctx.fillRect(-6,-27.5,12,1.4)}
 else{ctx.fillStyle='#4e3a2d';ctx.beginPath();ctx.ellipse(0,-27,6.8,4,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#d8bb8b';ctx.fillRect(-6.2,-27.4,12.4,1.4)}
 // weapons / carried things
 if(player){ctx.strokeStyle='#b7b9b8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(7,-13);ctx.lineTo(16,-30);ctx.stroke();ctx.strokeStyle='#d9b16f';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(5,-10);ctx.lineTo(9,-16);ctx.stroke();ctx.beginPath();ctx.moveTo(4,-9);ctx.lineTo(8,-11);ctx.stroke()}
 else if(kind==='guard'){ctx.strokeStyle='#4a3324';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12,7);ctx.lineTo(12,-31);ctx.stroke();poly(ctx,[[12,-31],[15,-23],[12,-17],[9,-23]],'#b5b4a5','#4a463c',.8);ctx.strokeStyle='#8a6a44';ctx.lineWidth=1.2;for(let k=0;k<2;k++){ctx.beginPath();ctx.moveTo(-11-k*1.6,2-k*7);ctx.lineTo(-11-k*1.6,11-k*7);ctx.stroke();poly(ctx,[[-11-k*1.6,2-k*7],[-8-k*1.6,0-k*7],[-5-k*1.6,3-k*7],[-8-k*1.6,6-k*7]],'#456f7a','#d6c28e',.7)}}
 else if(kind==='scholar'){ctx.fillStyle='#e5d1a0';ctx.fillRect(9,-12,9,11);ctx.fillStyle='#8e3f2d';ctx.fillRect(9,-12,9,2);ctx.strokeStyle='#a98a5a';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(12,-9);ctx.lineTo(12,-3);ctx.stroke()}
 else if(kind==='civilian'){ctx.fillStyle='#a88153';ctx.beginPath();ctx.ellipse(11,0,6,7,0,0,7);ctx.fill();ctx.fillStyle='#c59c64';ctx.beginPath();ctx.ellipse(11,-5,6,3,0,0,7);ctx.fill()}
 ctx.restore();
}

// small read-only-style hook for automated QA and curious players
window.__SAB={state,missions:MISSION_DEFS,sideMissions,relics:relicDefs,get target(){return getActionTarget()},interact:handleInteraction,teleport:(x,y)=>{state.x=x;state.y=y},finish:finishCurrentMission,fillPuzzle:()=>{if(puzzle){puzzle.cur=puzzle.target.slice();return true}return false},solvePuzzle:solvePuzzleAttempt,setLanguage:(l)=>{state.language=l;applyLanguage()},save:()=>saveGame(true),load:loadGame,get region(){return region},get mission(){return state.mission},get ending(){return endingOpen?computeEnding():null},get phase(){return getPhase()},time:t=>{timeOfDay=t},phaseNow:()=>getPhase()};
init();
})();

