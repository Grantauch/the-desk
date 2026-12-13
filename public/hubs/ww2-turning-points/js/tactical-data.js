// Historical Multi-Scale Operational & Tactical Battle Data (LOD 2 & LOD 3)
// Coordinates are real [lat, lon] around each turning point's operational sector.
// Unit types for 3D cast-brass/gunmetal war-room table miniatures:
//   "fleet" = Naval Task Force / Carrier / Armada miniature
//   "armor" = Armored / Infantry Corps miniature wedge
//   "air"   = Airfield / Radar / Airborne drop marker

export const TACTICAL_SECTORS = {
  "poland-1939": {
    sectorSpanDeg: 8.5,
    frontlines: [
      {
        side: "axis",
        style: "line",
        points: [[54.4, 18.0], [53.2, 18.4], [51.8, 17.2], [50.1, 18.2], [49.4, 19.8]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "3rd & 4th Armies",
        points: [[53.8, 17.5], [53.0, 19.6], [52.35, 20.95]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "10th Army Thrust",
        points: [[50.5, 18.0], [51.3, 19.6], [52.1, 20.85]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Soviet Entry (Sept 17)",
        points: [[52.5, 26.2], [52.3, 23.6]],
      },
    ],
    units: [
      { type: "armor", side: "axis", latLon: [53.2, 19.2], heading: 120 },
      { type: "armor", side: "axis", latLon: [51.1, 19.3], heading: 45 },
      { type: "armor", side: "allies", latLon: [52.23, 20.65], heading: -90 },
      { type: "fleet", side: "axis", latLon: [54.48, 18.68], heading: 200 },
    ],
    subPins: [
      {
        name: "WESTERPLATTE",
        latLon: [54.407, 18.671],
        tag: "04:45 · SEPT 1",
        detail: "The German battleship Schleswig-Holstein opened fire on the small Polish garrison at Westerplatte in Danzig harbor, among the first shots of the war. About 200 defenders held out for seven days.",
      },
      {
        name: "BZURA COUNTERATTACK",
        latLon: [52.22, 19.45],
        tag: "ARMY POZNAŃ",
        detail: "General Tadeusz Kutrzeba hit the flank of the German 8th Army on September 9 in the largest Polish counterattack of the campaign. It pushed the Germans back for several days before air attacks and reinforcements crushed it.",
      },
      {
        name: "WARSAW CITADEL",
        latLon: [52.265, 21.00],
        tag: "CAPITAL SIEGE",
        detail: "About 140,000 Polish soldiers and civilian volunteers held Warsaw under artillery fire and bombing until the city surrendered on September 28.",
      },
      {
        name: "BREST FORTRESS",
        latLon: [52.083, 23.655],
        tag: "XIX PANZER CORPS",
        detail: "Heinz Guderian's panzer corps captured Brest-Litovsk on September 17, then handed it to the Red Army on September 22 after a joint German and Soviet parade.",
      },
      {
        name: "LWÓW SECTOR",
        latLon: [49.84, 24.03],
        tag: "SOUTHERN FRONT",
        detail: "The Polish garrison of Lwów held off the German 1st Mountain Division from the west, then surrendered to Soviet troops who surrounded the city from the east on September 22.",
      },
    ],
  },

  "dunkirk-1940": {
    sectorSpanDeg: 3.4,
    frontlines: [
      {
        side: "allies",
        style: "line",
        points: [[50.97, 1.88], [50.84, 2.15], [50.86, 2.58], [51.09, 2.66]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Route Y Evacuation",
        points: [[51.06, 2.36], [51.28, 2.02], [51.13, 1.35]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Army Group A",
        points: [[50.72, 1.92], [50.90, 2.08]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Army Group B",
        points: [[50.95, 2.98], [51.02, 2.65]],
      },
    ],
    units: [
      { type: "fleet", side: "allies", latLon: [51.15, 2.18], heading: -65 },
      { type: "fleet", side: "allies", latLon: [51.18, 1.68], heading: -80 },
      { type: "armor", side: "axis", latLon: [50.78, 2.22], heading: 15 },
      { type: "armor", side: "axis", latLon: [50.96, 2.84], heading: -95 },
    ],
    subPins: [
      {
        name: "DUNKIRK EAST MOLE",
        latLon: [51.055, 2.368],
        tag: "239,555 FROM THE HARBOR",
        detail: "A narrow breakwater about 1,400 yards long, never built for ships to tie up against. Destroyers and ferries came alongside it anyway, and most of the rescued soldiers boarded here.",
      },
      {
        name: "MALO-LES-BAINS DUNES",
        latLon: [51.052, 2.418],
        tag: "LITTLE SHIPS BEACH",
        detail: "Soldiers waded out shoulder deep to reach small boats, many of them private yachts, fishing boats and river launches crewed by civilian volunteers.",
      },
      {
        name: "LILLE REARGUARD",
        latLon: [50.63, 3.06],
        tag: "FRENCH 1ST ARMY",
        detail: "About 35,000 French soldiers trapped at Lille held off seven German divisions from May 28 to May 31, buying time for the Dunkirk perimeter.",
      },
      {
        name: "PORT OF DOVER HQ",
        latLon: [51.126, 1.325],
        tag: "OPERATION DYNAMO",
        detail: "Vice Admiral Bertram Ramsay ran the rescue from tunnels dug into the cliffs under Dover Castle. Dynamo was named after the room that once held the tunnels' electrical generator.",
      },
      {
        name: "CALAIS CITADEL",
        latLon: [50.958, 1.852],
        tag: "HOLDING ACTION",
        detail: "British riflemen and French troops fought street by street from May 22 to May 26 to slow the German 10th Panzer Division's drive up the coast toward Dunkirk.",
      },
    ],
  },

  "britain-1940": {
    sectorSpanDeg: 5.5,
    frontlines: [
      {
        side: "allies",
        style: "arc",
        center: [51.35, 0.25],
        radiusDeg: 1.55,
      },
      {
        side: "axis",
        style: "arrow",
        label: "Luftflotte 2 (Pas-de-Calais)",
        points: [[50.85, 1.75], [51.28, 0.65], [51.50, -0.08]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Luftflotte 3 (Cherbourg)",
        points: [[49.70, -1.45], [50.65, -1.15], [51.15, -0.75]],
      },
    ],
    units: [
      { type: "air", side: "allies", latLon: [51.33, 0.03], heading: 135 },
      { type: "air", side: "allies", latLon: [51.55, -0.42], heading: 120 },
      { type: "fleet", side: "allies", latLon: [50.72, -0.95], heading: 90 },
      { type: "air", side: "axis", latLon: [50.82, 1.82], heading: -45 },
    ],
    subPins: [
      {
        name: "RAF BIGGIN HILL",
        latLon: [51.331, 0.032],
        tag: "NO. 11 GROUP SECTOR",
        detail: "Fighter station guarding the southern approach to London. German bombers hit it a dozen times during the battle, and its squadrons kept flying.",
      },
      {
        name: "BENTLEY PRIORY HQ",
        latLon: [51.628, -0.341],
        tag: "DOWDING SYSTEM",
        detail: "Fighter Command headquarters. Radar tracks and sightings from the Observer Corps were plotted here on a giant map table, then passed to the group and sector stations that sent up the fighters.",
      },
      {
        name: "DOVER CHAIN HOME",
        latLon: [51.14, 1.37],
        tag: "RADAR MASTS",
        detail: "Steel transmitter towers 360 feet tall that could spot German formations gathering over France up to about 80 miles away.",
      },
      {
        name: "EAST LONDON DOCKS",
        latLon: [51.505, -0.02],
        tag: "SEPT 7 BLITZ",
        detail: "On September 7, 348 German bombers and 617 fighters hit London's docks. The switch from bombing RAF airfields to bombing London gave Fighter Command time to recover.",
      },
      {
        name: "RAF UXBRIDGE BUNKER",
        latLon: [51.541, -0.465],
        tag: "NO. 11 GROUP OPS ROOM",
        detail: "Underground operations room of No. 11 Group. Leaving it on August 16, Churchill first said the words \"Never in the field of human conflict...\" and he spoke them to Parliament four days later.",
      },
    ],
  },

  "barbarossa-1941": {
    sectorSpanDeg: 13.0,
    frontlines: [
      {
        side: "allies",
        style: "line",
        points: [[59.8, 30.5], [57.2, 34.8], [55.8, 36.8], [54.1, 37.5], [50.5, 36.4]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Army Group North",
        points: [[55.5, 23.8], [57.8, 28.5], [59.5, 30.2]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "Army Group Center (Typhoon)",
        points: [[53.9, 27.6], [54.8, 32.0], [55.65, 36.5]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Zhukov Dec 5 Counterstroke",
        points: [[56.1, 37.9], [55.8, 35.4]],
      },
    ],
    units: [
      { type: "armor", side: "axis", latLon: [55.4, 34.5], heading: 85 },
      { type: "armor", side: "axis", latLon: [58.5, 29.5], heading: 45 },
      { type: "armor", side: "allies", latLon: [55.85, 37.3], heading: -95 },
      { type: "armor", side: "allies", latLon: [54.2, 37.6], heading: -110 },
    ],
    subPins: [
      {
        name: "KHIMKI APPROACH",
        latLon: [55.89, 37.44],
        tag: "ABOUT 30 KM FROM MOSCOW",
        detail: "By early December 1941 German forward units stood about 30 kilometers from Moscow, close enough to see the city through field glasses. Zhukov's counterattack began on December 5.",
      },
      {
        name: "SMOLENSK CORRIDOR",
        latLon: [54.78, 32.04],
        tag: "ARMY GROUP CENTER",
        detail: "The July to September 1941 fighting around Smolensk cost the Germans about two months on the road to Moscow.",
      },
      {
        name: "LENINGRAD PERIMETER",
        latLon: [59.93, 30.33],
        tag: "872-DAY SIEGE",
        detail: "German and Finnish armies cut Leningrad off by land in September 1941. In winter, trucks crossed frozen Lake Ladoga on the Road of Life to bring in food. About one million civilians died during the siege.",
      },
      {
        name: "TULA ARSENAL CITY",
        latLon: [54.19, 37.61],
        tag: "SOUTHERN FLANK",
        detail: "Workers' militias and the Soviet 50th Army held Tula against Guderian's 2nd Panzer Army, protecting Moscow from the south.",
      },
      {
        name: "VYAZMA POCKET",
        latLon: [55.21, 34.29],
        tag: "OCTOBER MUD",
        detail: "In October 1941 the Germans surrounded several Soviet armies around Vyazma and Bryansk. Autumn rains then turned the dirt roads into deep mud, and the trapped Soviet divisions fought on long enough to slow the drive on Moscow.",
      },
    ],
  },

  "pearl-harbor-1941": {
    sectorSpanDeg: 3.2,
    frontlines: [
      {
        side: "axis",
        style: "arrow",
        label: "1st Wave (Fuchida · 07:48)",
        points: [[22.65, -158.10], [21.75, -158.08], [21.37, -157.96]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "2nd Wave (Shimazaki · 08:54)",
        points: [[22.45, -157.50], [21.65, -157.72], [21.36, -157.93]],
      },
    ],
    units: [
      { type: "fleet", side: "allies", latLon: [21.363, -157.952], heading: 45 },
      { type: "fleet", side: "axis", latLon: [22.75, -158.0], heading: 180 },
      { type: "air", side: "allies", latLon: [21.48, -158.04], heading: 0 },
    ],
    subPins: [
      {
        name: "BATTLESHIP ROW",
        latLon: [21.364, -157.950],
        tag: "USS ARIZONA · ABOUT 08:06",
        detail: "A converted 16 inch armor piercing shell dropped as a bomb set off USS Arizona's forward ammunition magazine, killing 1,177 crewmen. USS Oklahoma rolled over nearby.",
      },
      {
        name: "FORD ISLAND NAS",
        latLon: [21.362, -157.962],
        tag: "HARBOR CENTER",
        detail: "Japanese planes bombed the seaplane ramps at the Naval Air Station a few minutes before 8:00. At 7:58 the base radioed the message AIR RAID PEARL HARBOR X THIS IS NOT DRILL.",
      },
      {
        name: "HICKAM FIELD",
        latLon: [21.328, -157.943],
        tag: "ARMY AIR FORCES",
        detail: "Japanese bombers and fighters wrecked B-17 and B-18 bombers parked in rows so the Americans could not chase the carriers.",
      },
      {
        name: "WHEELER FIELD",
        latLon: [21.483, -158.040],
        tag: "CENTRAL OAHU",
        detail: "P-40 fighters were parked wingtip to wingtip to guard against sabotage, which made them easy targets. Lieutenants George Welch and Kenneth Taylor took off from Haleiwa and were credited with six Japanese planes.",
      },
      {
        name: "OPANA POINT RADAR",
        latLon: [21.685, -158.008],
        tag: "07:02 DETECTION",
        detail: "Privates Joseph Lockard and George Elliott saw a huge blip 132 miles north on their SCR-270 radar. An officer told them not to worry because a flight of American B-17s was expected.",
      },
    ],
  },

  "midway-1942": {
    sectorSpanDeg: 6.2,
    frontlines: [
      {
        side: "axis",
        style: "arrow",
        label: "Nagumo Carrier Force",
        points: [[31.2, -179.5], [30.1, -178.4]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "TF-16 & TF-17 Ambush",
        points: [[30.8, -175.4], [30.2, -177.8]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Midway PBY Recon",
        points: [[28.21, -177.37], [30.0, -178.3]],
      },
    ],
    units: [
      { type: "fleet", side: "allies", latLon: [30.7, -175.8], heading: -115 },
      { type: "fleet", side: "allies", latLon: [31.1, -175.5], heading: -120 },
      { type: "fleet", side: "axis", latLon: [30.15, -178.45], heading: 135 },
      { type: "air", side: "allies", latLon: [28.21, -177.37], heading: -25 },
    ],
    subPins: [
      {
        name: "KIDŌ BUTAI (10:22 AM)",
        latLon: [30.15, -178.45],
        tag: "AKAGI · KAGA · SŌRYŪ",
        detail: "Dive bombers from Enterprise, led by Wade McClusky, and from Yorktown, led by Max Leslie, set three Japanese carriers on fire in about six minutes.",
      },
      {
        name: "TASK FORCE 16 ('POINT LUCK')",
        latLon: [30.65, -175.85],
        tag: "ENTERPRISE & HORNET",
        detail: "Rear Admiral Raymond Spruance waited northeast of Midway with USS Enterprise and USS Hornet at a spot code named Point Luck, picked using the broken Japanese code.",
      },
      {
        name: "TASK FORCE 17 (YORKTOWN)",
        latLon: [31.15, -175.55],
        tag: "REPAIRED IN 72 HOURS",
        detail: "Badly damaged at the Coral Sea in May, Yorktown was patched up at Pearl Harbor in about three days. Her dive bombers sank Sōryū before Hiryū's planes crippled her.",
      },
      {
        name: "HIRYŪ COUNTERSTRIKE",
        latLon: [30.95, -178.85],
        tag: "4TH CARRIER HIT · 17:03",
        detail: "The one Japanese carrier still fighting sent two strikes against Yorktown. Dive bombers from Enterprise and Yorktown set Hiryū on fire late that afternoon.",
      },
      {
        name: "MIDWAY ATOLL AIRFIELD",
        latLon: [28.208, -177.374],
        tag: "EASTERN ISLAND",
        detail: "Navy PBY Catalina flying boats from Midway spotted the Japanese carriers on the morning of June 4. The Marine and Navy garrison then survived the first Japanese air raid on the island.",
      },
    ],
  },

  "stalingrad-1942": {
    sectorSpanDeg: 4.8,
    frontlines: [
      {
        side: "axis",
        style: "line",
        points: [[49.1, 43.7], [48.95, 44.52], [48.55, 44.55], [48.35, 43.9]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "SW Front (Op. Uranus North)",
        points: [[49.55, 42.8], [48.95, 43.3], [48.69, 43.53]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Stalingrad Front (Op. Uranus South)",
        points: [[48.10, 44.6], [48.35, 43.9], [48.67, 43.55]],
      },
    ],
    units: [
      { type: "armor", side: "allies", latLon: [49.35, 43.1], heading: 155 },
      { type: "armor", side: "allies", latLon: [48.20, 44.3], heading: -65 },
      { type: "armor", side: "axis", latLon: [48.72, 44.38], heading: 90 },
    ],
    subPins: [
      {
        name: "MAMAYEV KURGAN (HILL 102)",
        latLon: [48.742, 44.537],
        tag: "THE HIGH GROUND",
        detail: "An ancient burial mound that looks down on the whole city and the Volga crossings. It changed hands many times in hand to hand fighting.",
      },
      {
        name: "TRACTOR & RED OCTOBER PLANTS",
        latLon: [48.802, 44.585],
        tag: "INDUSTRIAL RUINS",
        detail: "Wrecked tank and steel factories on the northern riverfront. Chuikov's 62nd Army kept its lines within grenade range of the Germans so German planes could not bomb them without hitting their own men.",
      },
      {
        name: "PAVLOV'S HOUSE",
        latLon: [48.716, 44.531],
        tag: "58 DAYS",
        detail: "A four story apartment building held by Sergeant Yakov Pavlov's platoon with antitank rifles, machine guns and mines. It never fell.",
      },
      {
        name: "KALACH-ON-DON LINKUP",
        latLon: [48.69, 43.53],
        tag: "NOV 23 · OPERATION URANUS",
        detail: "The two Soviet pincers met near the Don River town of Kalach, trapping about 290,000 Axis soldiers in what the Germans called the Kessel, the cauldron.",
      },
      {
        name: "UNIVERMAG BASEMENT HQ",
        latLon: [48.707, 44.514],
        tag: "JAN 31, 1943 SURRENDER",
        detail: "Paulus surrendered in the basement of this ruined department store, one day after Hitler promoted him to field marshal. No German field marshal had ever been captured before.",
      },
    ],
  },

  "el-alamein-1942": {
    sectorSpanDeg: 2.6,
    frontlines: [
      {
        side: "axis",
        style: "line",
        points: [[31.02, 28.85], [30.88, 28.86], [30.72, 28.84], [30.52, 28.80], [30.36, 28.76]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "XXX Corps (Op. Lightfoot)",
        points: [[30.88, 29.38], [30.90, 29.02], [30.92, 28.76]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "X Corps (Op. Supercharge)",
        points: [[30.80, 29.26], [30.86, 28.88], [30.96, 28.48]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "XIII Corps (Munassib)",
        points: [[30.48, 29.22], [30.50, 28.86]],
      },
    ],
    units: [
      { type: "armor", side: "allies", latLon: [30.88, 29.10], heading: -85 },
      { type: "armor", side: "allies", latLon: [30.55, 29.06], heading: -90 },
      { type: "armor", side: "axis", latLon: [30.89, 28.72], heading: 95 },
      { type: "fleet", side: "allies", latLon: [31.18, 29.15], heading: -105 },
      { type: "air", side: "allies", latLon: [30.78, 29.45], heading: -80 },
    ],
    subPins: [
      {
        name: "MITEIRIYA RIDGE",
        latLon: [30.835, 28.895],
        tag: "OPERATION LIGHTFOOT · OCT 23",
        detail: "A low desert ridge attacked on the first night by British, New Zealand, South African and Scottish Highland infantry behind the opening barrage.",
      },
      {
        name: "KIDNEY RIDGE ('SNIPE')",
        latLon: [30.905, 28.785],
        tag: "OUTPOST SNIPE · OCT 27",
        detail: "About 300 men of the 2nd Rifle Brigade with 19 antitank guns held a desert outpost for a day and knocked out dozens of German and Italian tanks.",
      },
      {
        name: "TEL EL EISA COAST",
        latLon: [30.975, 28.855],
        tag: "AUSTRALIAN 9TH DIVISION",
        detail: "General Leslie Morshead's Australians attacked along the coast and drew Rommel's German reserves north, opening the way for the final breakthrough.",
      },
      {
        name: "EL ALAMEIN STATION",
        latLon: [30.838, 28.954],
        tag: "EIGHTH ARMY RAILHEAD",
        detail: "A small railway stop about 66 miles west of Alexandria. Here only about 40 miles of desert separate the Mediterranean from the Qattara Depression, which tanks could not cross.",
      },
      {
        name: "QATTARA ESCARPMENT",
        latLon: [30.38, 28.78],
        tag: "FREE FRENCH & XIII CORPS",
        detail: "Steep cliffs and soft salt marsh sealed the southern end of the line, so Rommel could not swing around it the way he had in earlier desert battles.",
      },
    ],
  },

  "kursk-1943": {
    sectorSpanDeg: 4.2,
    frontlines: [
      {
        side: "allies",
        style: "line",
        points: [[52.55, 36.45], [52.35, 35.40], [51.75, 35.15], [50.95, 35.55], [50.62, 36.55]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "9th Army (Model)",
        points: [[52.78, 36.15], [52.35, 36.12]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "4th Panzer & II SS Panzer",
        points: [[50.52, 36.32], [50.98, 36.48], [51.04, 36.72]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "5th Guards Tank Counterstroke",
        points: [[51.28, 37.15], [51.04, 36.73]],
      },
    ],
    units: [
      { type: "armor", side: "axis", latLon: [52.58, 36.14], heading: 180 },
      { type: "armor", side: "axis", latLon: [50.76, 36.46], heading: 35 },
      { type: "armor", side: "allies", latLon: [51.12, 36.82], heading: -135 },
      { type: "armor", side: "allies", latLon: [52.26, 36.12], heading: 0 },
      { type: "air", side: "allies", latLon: [51.73, 36.25], heading: -150 },
    ],
    subPins: [
      {
        name: "PROKHOROVKA TANK FIELD",
        latLon: [51.037, 36.732],
        tag: "JULY 12 · 5TH GUARDS TANK",
        detail: "General Pavel Rotmistrov's 5th Guards Tank Army charged the II SS Panzer Corps at close range. The Soviets lost far more tanks, but the German southern push never got past this field.",
      },
      {
        name: "PONYRI STATION",
        latLon: [52.316, 36.305],
        tag: "CENTRAL FRONT · ROKOSSOVSKY",
        detail: "Called the Little Stalingrad of Kursk. Soviet engineers, antitank guns and T-34s stopped Walter Model's heavy Ferdinand tank destroyers at this railway village.",
      },
      {
        name: "TEPLOVSKIE HEIGHTS",
        latLon: [52.248, 36.045],
        tag: "NORTHERN RIDGE",
        detail: "High ground looking over the Kursk plain, held against repeated attacks by Tiger tanks of the German 9th Army and by dive bombers.",
      },
      {
        name: "OBOYAN HIGHWAY",
        latLon: [51.215, 36.275],
        tag: "1ST TANK ARMY",
        detail: "The direct road north to Kursk, blocked by General Mikhail Katukov's dug in T-34s. That pushed Hoth's 4th Panzer Army east toward Prokhorovka.",
      },
      {
        name: "BELGOROD SOUTHERN SHOULDER",
        latLon: [50.595, 36.587],
        tag: "RETAKEN · AUG 5",
        detail: "The Germans launched their southern attack from here. The Red Army retook Belgorod and Orel on August 5, and Moscow fired its first victory salute of the war that night.",
      },
    ],
  },

  "dday-1944": {
    sectorSpanDeg: 2.8,
    frontlines: [
      {
        side: "axis",
        style: "line",
        points: [[49.65, -1.25], [49.42, -1.16], [49.36, -0.88], [49.34, -0.52], [49.29, -0.22]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Western Naval Task Force",
        points: [[50.15, -1.15], [49.46, -1.18]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Force O (Omaha)",
        points: [[50.10, -0.88], [49.38, -0.87]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Eastern Naval Task Force",
        points: [[50.18, -0.45], [49.35, -0.45]],
      },
    ],
    units: [
      { type: "fleet", side: "allies", latLon: [49.65, -0.88], heading: 180 },
      { type: "fleet", side: "allies", latLon: [49.62, -0.42], heading: 185 },
      { type: "air", side: "allies", latLon: [49.41, -1.32], heading: 160 },
      { type: "armor", side: "axis", latLon: [49.18, -0.37], heading: 0 },
    ],
    subPins: [
      {
        name: "OMAHA BEACH",
        latLon: [49.369, -0.871],
        tag: "06:30 · U.S. 1ST & 29TH DIVISIONS",
        detail: "The bloodiest beach on D-Day. American infantry crossed open sand and climbed bluffs up to about 150 feet high under fire from the German 352nd Infantry Division.",
      },
      {
        name: "UTAH BEACH & STE-MÈRE-ÉGLISE",
        latLon: [49.416, -1.175],
        tag: "VII CORPS · 82ND & 101ST AIRBORNE",
        detail: "About 23,000 troops landed at Utah with light losses. During the night about 13,000 American paratroopers had dropped inland to seize the causeways off the beach.",
      },
      {
        name: "POINTE DU HOC",
        latLon: [49.396, -0.989],
        tag: "2ND RANGER BATTALION",
        detail: "Lieutenant Colonel James Rudder's Rangers fired rocket grappling hooks and climbed 100 foot cliffs. The big guns had been moved inland, and Rangers found and wrecked them in an orchard that morning.",
      },
      {
        name: "GOLD & JUNO BEACHES",
        latLon: [49.342, -0.520],
        tag: "BRITISH 50TH & CANADIAN 3RD",
        detail: "British troops at Gold and Canadians at Juno broke through the sea walls. By nightfall the Canadians had pushed farther inland than any other Allied force that day.",
      },
      {
        name: "SWORD & PEGASUS BRIDGE",
        latLon: [49.292, -0.265],
        tag: "BRITISH 3RD & 6TH AIRBORNE",
        detail: "At 12:16 a.m., British gliders landed yards from the Caen Canal bridge and captured it in about ten minutes, guarding the eastern flank against German tanks.",
      },
    ],
  },

  "bulge-1944": {
    sectorSpanDeg: 3.0,
    frontlines: [
      {
        side: "axis",
        style: "line",
        points: [[50.55, 6.20], [50.35, 5.45], [50.15, 5.05], [49.90, 5.35], [49.75, 6.15]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "6th SS Panzer Army (Dietrich)",
        points: [[50.42, 6.35], [50.40, 5.82]],
      },
      {
        side: "axis",
        style: "arrow",
        label: "5th Panzer Army Drive",
        points: [[50.15, 6.28], [50.08, 5.55], [50.15, 5.08]],
      },
      {
        side: "allies",
        style: "arrow",
        label: "Patton 3rd Army Relief",
        points: [[49.55, 5.72], [49.98, 5.72]],
      },
    ],
    units: [
      { type: "armor", side: "axis", latLon: [50.12, 5.95], heading: -95 },
      { type: "armor", side: "allies", latLon: [50.00, 5.72], heading: 90 },
      { type: "armor", side: "allies", latLon: [49.68, 5.72], heading: 0 },
    ],
    subPins: [
      {
        name: "BASTOGNE PERIMETER",
        latLon: [50.000, 5.717],
        tag: "101ST AIRBORNE · 'NUTS!'",
        detail: "Seven roads meet at Bastogne. The surrounded 101st Airborne and tanks of the 10th Armored Division held it from December 20 until Patton's troops broke through on December 26.",
      },
      {
        name: "ST. VITH CROSSROADS",
        latLon: [50.281, 6.127],
        tag: "7TH ARMORED DIVISION",
        detail: "General Bruce Clarke's troops held this road junction for six days, jamming German supply columns and wrecking Hitler's timetable for reaching Antwerp.",
      },
      {
        name: "ELSENBORN RIDGE",
        latLon: [50.453, 6.235],
        tag: "NORTHERN SHOULDER",
        detail: "The U.S. 2nd and 99th Infantry Divisions stopped the 6th SS Panzer Army here with massed artillery, some of it using new proximity fuzes.",
      },
      {
        name: "CELLES (HIGH WATER MARK)",
        latLon: [50.228, 5.008],
        tag: "4 MILES FROM THE MEUSE",
        detail: "The farthest point of the German advance. Out of fuel near Celles, the 2nd Panzer Division was destroyed by the U.S. 2nd Armored Division and Allied fighter bombers.",
      },
      {
        name: "PATTON'S RELIEF CORRIDOR",
        latLon: [49.82, 5.72],
        tag: "4TH ARMORED · DEC 26",
        detail: "Patton turned much of his Third Army 90 degrees north and attacked toward Bastogne on December 22. Tanks led by Lieutenant Colonel Creighton Abrams broke through on December 26.",
      },
    ],
  },

  "end-1945": {
    sectorSpanDeg: 7.5,
    frontlines: [
      {
        side: "allies",
        style: "arrow",
        label: "U.S. Third Fleet Entry",
        points: [[33.4, 140.4], [34.8, 139.8], [35.36, 139.76]],
      },
    ],
    units: [
      { type: "fleet", side: "allies", latLon: [35.36, 139.76], heading: 0 },
      { type: "fleet", side: "allies", latLon: [34.6, 140.1], heading: -15 },
      { type: "air", side: "allies", latLon: [35.45, 139.35], heading: 90 },
    ],
    subPins: [
      {
        name: "USS MISSOURI (TOKYO BAY)",
        latLon: [35.358, 139.756],
        tag: "09:02 · SEPT 2, 1945",
        detail: "With 258 Allied warships anchored in Tokyo Bay, the surrender ceremony on the deck of USS Missouri took about 23 minutes.",
      },
      {
        name: "ATSUGI AIRFIELD",
        latLon: [35.454, 139.450],
        tag: "11TH AIRBORNE · AUG 30",
        detail: "MacArthur landed at Atsugi on August 30. During the September 2 ceremony, about 400 B-29 bombers and 1,500 carrier planes flew over Tokyo Bay.",
      },
      {
        name: "YOKOSUKA NAVAL BASE",
        latLon: [35.293, 139.671],
        tag: "ALLIED LANDING · AUG 30",
        detail: "U.S. Marines and British Royal Marines came ashore without a fight and took over the forts guarding the entrance to Tokyo Bay.",
      },
      {
        name: "HIROSHIMA",
        latLon: [34.395, 132.455],
        tag: "AUG 6, 1945",
        detail: "The first atomic bomb used in war destroyed most of Hiroshima. About 70,000 to 80,000 people died that day. Nagasaki was bombed three days later, the same day the Soviet Union invaded Manchuria.",
      },
    ],
  },
};
