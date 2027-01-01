'use strict'
// The race keeps car 21 as the player's physics slot. Only the roster assignment changes.
const gridTeams=[
 ['Scuderia Veloce Modena','SVM','VM-16','E1062C 111114 FFD166',[94,86,89,90],'Modena Dynamics|Aero-V|Hypercell|Valvola','Modena’s long straights are the test bench for a slim rear wing and a car that comes alive under hard braking.'],
 ['Solaris Kinetic GP','SKG','SK-7','0D1B2A FF4D00 00F5D4',[92,90,91,95],'Kinetic Energy|Helionix|Aether Fuel|Orbital Systems','Solaris harvests energy in the braking zones and spends it on a late charge out of the corner.'],
 ['Apex Carbon Motorsport','ACM','AC-44','1B1F23 C5CBD3 00E5FF',[89,95,94,85],'CarbonX|Synapse Sensors|Quantum Alloys|Stratum','A rigid carbon chassis keeps the front axle planted. Apex rewards a smooth hand through long, loaded corners.'],
 ['Papaya Pulse Racing','PPR','PP-04','FF7A00 1D2D44 FFFFFF',[96,84,86,93],'Vibe Stream|Kilo-Watt|Nexus Net|Freq-Tek','This independent outfit trims drag to the limit. Get a clean exit at Junção and let the car climb.'],
 ['Bandeirante Aero Works','BAW','BA-11','009C3B FFDF00 002776',[87,96,92,88],'Terra-Grid|Sao Paulo Fluidics|Amazonia Bio-Fuel|Aero-Forge','Built in São Paulo, the BA-11 keeps its composure over the crests and tight changes of direction at Interlagos.'],
 ['Valkyrie Quantum Engineering','VQE','VQ-02','044736 0B0F10 C3F53C',[85,93,97,84],'Quantum Drive|Chronos AI|Hyperion Labs|Iso-Grid','This British engineering team trades a little top speed for confidence in high-speed turns.'],
 ['Kurogane Hyper-Drive','KHD','KH-01','F4F5F7 D90429 2B2D42',[93,89,87,91],'Shin-Tech|Cyber-Cell|Neo-Drive|Mecha-Lubes','Kurogane pairs a light alloy frame with a responsive hybrid drive. Its strength is the first few lengths out of a slow corner.'],
 ['Nebula Dynamics F43','NDF','F43','240046 FF007F 3A86FF',[91,87,85,96],'Cosmos Net|Dark Matter Labs|Pulsar Gear|Astron-X','The F43 rotates quickly and carries a fierce burst of electrical power. Keep a little in reserve for the final straight.'],
 ['Vanta Works Detroit','VWD','VW-09','0F172A E2E8F0 3B82F6',[95,83,88,94],'Detroit Heavy|Iron-Core|Turbo-Forge|Stealth-Alloy','Detroit’s torque specialists build for straight-line battles. Catch a tow and pull out just before the braking boards.'],
 ['Borealis Alpine Lab','BAL','BL-19','00A8E8 1C2541 FF3366',[88,94,93,87],'Nordic Kinetics|Glacier Cooling|Cryo-Drive|Altitude Tech','The Nordic team tunes its suspension for smooth weight transfer over fast, rolling sections.'],
 ['Helios Garuda Racing','HGR','HG-27','2D142C EE4540 F9C74F',[90,91,86,92],'Indus Solar|Garuda-Aero|Nusa Energy|Volt-Stryke','A young team with a featherweight chassis and a knack for timing its energy deployment on the uphill run.']
].map(([name,code,chassis,cols,stats,brands,bio],i)=>{
 const colors=cols.split(' ').map(c=>'#'+c)
 const [speed,handling,aero,boost]=stats.map(x=>1+(x-90)*.00125)
 return {name,code,chassis,colors,stats,sponsors:brands.split('|'),bio,speed,handling,aero,boost,tint:colors[[0,1,2,0,1,2,0,1,2,0,1][i]]}
})
const roster=[
 ['16','Matteo Bellini','Qualifier / Late-Braker','A karting graduate from Modena, Bellini finds his best lap on fresh rubber. He measures braking points by the seams in the asphalt.'],
 ['55','Sofia Conti','Tire Whisperer / Consistent','Conti learned tyre management in endurance racing. Her quiet steering inputs often leave enough grip for a last-lap attack.'],
 ['07','Kaelen Vance','Boost Specialist / Aggressive','Vance studied electric racing before his first single-seater season. He likes to save a full burst for the second half of a pass.'],
 ['29','Zara Al-Mansoor','Aero Tactician / Clean','Al-Mansoor spent her junior winters in the simulator studying turbulent air. She pulls out early to find clean air for turn-in.'],
 ['44','Devon Brooks','Cornering Ace / High-Grip','Brooks grew up on short, twisting tracks. His signature is a single, decisive steering input that carries speed all the way to the exit.'],
 ['63','Henrik Lindholm','Metronome / Low-Error','A former test driver, Lindholm can repeat a sector to the tenth. He builds his races around long stints and precise pit entries.'],
 ['04','Lucas Moretti','Top-Speed Hunter / Slipstream','Moretti honed his racecraft on fast junior circuits. He will follow for an entire sector to catch a tow at the right moment.'],
 ['81','Maya Lin','Dive-Bomber / Fearless','Lin earned her seat with a series of last-corner wins. Give her a gap under braking and she will try to take it.'],
 ['11','Rafael Silveira','Interlagos Specialist / Home Hero','Silveira grew up within earshot of Interlagos. He knows which kerbs he can attack and where the uphill straight really begins.'],
 ['22','Camila Tavares','Wet-Weather Ace / Technical','Tavares trained on rain-soaked kart tracks in southern Brazil. She reads standing water early and searches for grip away from the rubber.'],
 ['02','Callum Reid','Downforce Max / High-Load','Reid spent a season helping develop the Valkyrie floor. He trusts the car most when the fast corners put it under load.'],
 ['77','Freya Novak','Strategy Grinder / Precision','Novak used to chart rival pit windows between races. She excels at setting a target pace and staying clear of traffic.'],
 ['01','Ren Takahashi','Apex Shredder / Reflexes','Years of close kart racing taught Takahashi to change line in an instant. He clips the inside kerb with centimetres to spare.'],
 ['18','Haruka Sato','Launch Master / Tactical','Sato practises starts in every grip condition. She picks an escape route before the lights go out and rarely gets boxed in.'],
 ['13','Nova Sterling','Wildcard / Overdrive','Sterling made her name taking unconventional lines through busy fields. She turns a late apex into a sudden burst of speed.'],
 ['99','Jaxen Cruz','Chaos Merchant / High-Risk','Cruz enjoys a three-wide fight. His most memorable passes start with a feint to the outside and a quick change of direction.'],
 ['09','Colton Hayes','Torque Bruiser / Defender','Hayes cut his teeth on American road courses. He places the car early, protects the inside and uses torque to get clear.'],
 ['31','Brianna Cole','Drafting Pro / Relentless','Cole learned to read the draft on long straights. She shadows a rival through the bends and attacks as soon as the road opens.'],
 ['19','Emil Solberg','Flow State / Smooth','Solberg learned to balance a car on low-grip training circuits. His smooth transitions make the fast sweepers look effortless.'],
 ['48','Ingrid Halvorsen','Sector-2 King / Composed','Halvorsen works through the middle sector as one continuous sequence. She gives up an early apex to gain time two corners later.'],
 ['27','Arjun Nair','ERS Optimizer / Opportunist','Nair started out analysing energy traces for a student racing team. He watches for a rival to run out of boost before committing.'],
 ['66','Nadia Kusuma','Underdog Charger / Brave','Kusuma rose through regional racing on a small budget. She stays patient in traffic, then takes the long way round when the inside closes.']
].map(([num,name,traits,bio],index)=>({num,name,traits,bio,index,team:index>>1,short:name.split(' ').at(-1)}))
const teams=gridTeams.map(t=>t.name), codes=gridTeams.map(t=>t.code), palette=gridTeams.map(t=>t.tint), chassis=gridTeams.map(t=>t.chassis)
const numbers=roster.map(d=>d.num),driverCodes=roster.map(d=>d.index===5?'LND':d.short.replace('-','').slice(0,3).toUpperCase())
const seats=gridTeams.map((_,i)=>2*i),lineUp=roster.map(d=>d.team)
const seat=(i,t)=>i===21?seats[t]:i===seats[t]?21:i,teamOf=(i,t)=>lineUp[seat(i,t)]
const portraits=[]
function loadPortraits(){
 return Promise.all([1,2].map(async n=>{
   const img=new Image();img.src=raceAsset('grid'+n+'.png');await img.decode()
   // Exact boundaries of the two studio sheets. Frame from hair to collar,
   // keeping each face centred without resampling the original pixels.
   const first=n===1,cols=first?3:5
   const centers=first?[196,562,931,197,562,933,194,563,930,196,562,933]:
    [193,537,896,1252,1601,191,538,894,1249,1602]
   centers.forEach((x,i)=>{
    const y=(first?[0,353,706,1059]:[0,443])[Math.floor(i/cols)]+2
    const c=document.createElement('canvas')
    c.width=first?246:310;c.height=first?280:353
    c.getContext('2d',{alpha:false}).drawImage(img,x-c.width/2,y,c.width,c.height,0,0,c.width,c.height)
    portraits[(first?0:12)+i]=c.toDataURL('image/png')
   })
 }))
}

function crest(i){
 const [p,s,a]=gridTeams[i].colors,mark=[
  '<path fill="'+p+'" d="M12 14L50 4 88 14 80 48 50 76 20 48Z"/><path fill="'+a+'" d="M0 18L38 25 50 49 62 25 100 18 89 30 70 34 66 40 82 37 76 44 62 47 50 65 38 47 24 44 18 37 34 40 30 34 11 30Z"/>',
  '<g fill="none" stroke="'+a+'" stroke-width="3" transform="rotate(-29 50 40)"><ellipse cx="50" cy="40" rx="50" ry="18"/><circle cx="50" cy="40" r="30" stroke-dasharray="3 6.42"/></g><circle cx="50" cy="40" r="19" fill="'+s+'"/>',
  '<path fill="'+s+'" d="M1 68L46 5H60L16 68ZM45 68L65 38 85 68Z"/><path d="M23 68L64 10 99 68 67 33 40 68Z"/>',
  '<path fill="'+p+'" d="M2 22L38 40 2 60 56 40ZM45 12L98 40 45 69 77 40Z"/><path stroke="'+a+'" fill="none" stroke-width="4" d="M17 40H34L40 27 49 58 57 19 65 40H83"/>',
  '<g fill="none" stroke="'+s+'"><circle cx="50" cy="41" r="22" stroke-width="9" stroke-dasharray="7 4.52"/><circle cx="50" cy="41" r="17" stroke-width="6"/></g><path fill="'+s+'" d="M0 20L33 30 34 38 8 31ZM12 37L31 42V50L19 46ZM100 20L67 30 66 38 92 31ZM88 37L69 42V50L81 46Z"/>',
  '<path d="M1 9L39 23 50 51 61 23 99 9 86 27 68 32 50 72 32 32 14 27ZM15 33L30 37 37 54ZM85 33L70 37 63 54Z"/>',
  '<path d="M50 5L88 22V58L50 75 12 58V22Z" fill="none" stroke="'+p+'" stroke-width="5"/><path fill="'+s+'" d="M30 23H41V58H30ZM59 22H74L55 39 74 58H59L42 39Z"/>',
  '<path d="M43 0L54 28 87 10 66 36 99 44 66 48 72 72 51 54 31 80 37 51 1 62 29 40 9 19 39 29Z"/><path fill="'+p+'" d="M26 54L36 25H45L54 42 60 25H70L60 54H51L43 36 36 54Z"/><ellipse cx="50" cy="40" rx="48" ry="14" fill="none" stroke="'+s+'" stroke-width="3" transform="rotate(-23 50 40)"/>',
  '<path fill="'+s+'" d="M2 10L50 35 98 10 84 42 50 70 16 42 11 31 50 54 81 31 50 46 8 24Z"/><path d="M24 6H76L50 26Z"/>',
  '<path fill="'+p+'" d="M1 62L34 16 46 30 60 7 99 62 62 32 46 51 32 39Z"/><path fill="'+a+'" d="M11 52L49 63 87 52 49 76Z"/>',
  '<path d="M0 15L38 28 50 56 62 28 100 15 90 31 67 39 62 51 88 37 79 51 50 72 21 51 12 37 38 51 33 39 10 31Z"/><circle cx="50" cy="28" r="16" fill="'+s+'" stroke="'+a+'" stroke-width="6" stroke-dasharray="4 4.38"/>'
 ][i]
 return '<svg viewBox="0 0 100 80" fill="'+a+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+mark+'</svg>'
}
