// Every figure the colony runs on. src points into SOURCES; 'est' marks our own engineering estimate.
export const SOURCES = {
  crew: ['Ewert & Stromgren, Astronaut Mass Balance for Long Duration Missions, NASA, 2019', 'https://ntrs.nasa.gov/api/citations/20190027563/downloads/20190027563.pdf'],
  water: ['Wheeler, Bioregenerative Life Support talk, NASA, 2022', 'https://ntrs.nasa.gov/api/citations/20220006578/downloads/USC%20Talk%20on%20Bioregenerative%20Life%20Support%20April%202022.pdf'],
  co2: ['NASA Technical Brief OCHMO-TB-004, Carbon Dioxide, 2023', 'https://www.nasa.gov/wp-content/uploads/2023/12/ochmo-tb-004-carbon-dioxide.pdf'],
  air: ['NASA Technical Brief OCHMO-TB-003, Habitable Atmosphere, 2023', 'https://www.nasa.gov/wp-content/uploads/2023/12/ochmo-tb-003-habitable-atmosphere.pdf'],
  recycle: ['Status of ISS Water Management and Recovery, NASA, 2023', 'https://ntrs.nasa.gov/api/citations/20230009809/downloads/ICES%202023-097%20Status%20of%20ISS%20Water%20Management%20and%20Recovery_Presentation_v1.0.pdf'],
  crops: ["NASA's Contributions to Vertical Farming, 2020 (chamber harvests)", "https://ntrs.nasa.gov/api/citations/20205008832/downloads/NASA%20TM-2020-5008832%20NASA's%20Contributions%20to%20Vertical%20Farming.pdf"],
  mec: ['Modified Energy Cascade crop model, coefficients as in BioSim', 'https://github.com/scottbell/biosim'],
  led: ['Michigan State University, Update on LED efficacy, 2024', 'https://www.canr.msu.edu/floriculture/uploads/files/2024-01, Update on LED efficacy.pdf'],
  fission: ['NASA Fission Surface Power, IAC 2024', 'https://ntrs.nasa.gov/api/citations/20240011694/downloads/IAC%202024%20Manuscript_FSP%20FINAL.pdf'],
  power: ['Rucker et al., Solar vs Fission Surface Power for Mars, NASA, 2016', 'https://ntrs.nasa.gov/api/citations/20160011275/downloads/20160011275.pdf'],
  sun: ['Appelbaum & Flood, Solar Radiation on Mars: Update 1990, NASA TM-103623', 'https://ntrs.nasa.gov/api/citations/19910009888/downloads/19910009888.pdf'],
  storm: ['2018 Mars global dust storm, NASA, 2019', 'https://ntrs.nasa.gov/api/citations/20190027303/downloads/20190027303.pdf'],
  well: ['Hoffman et al., Mining Water Ice on Mars, NASA, 2017', 'https://ntrs.nasa.gov/api/citations/20170000379/downloads/20170000379.pdf'],
  mit: ['Do et al., Assessment of the Mars One Mission Plan, MIT, 2016', 'https://core.ac.uk/download/78055909.pdf'],
  starve: ['The limits of human starvation, Emergency Nutrition Network', 'https://ennonline.net/fex/15/limits'],
  est: ['Our own engineering estimate', ''],
};

export const N = {
  // time
  solHours: 24.6597, missionSols: 759, solsPerYear: 668.6, lat: 39.09, startLs: 95,
  // people
  crew: 100, activity: 1.745, minActivity: 1.35,
  drink: 3.56, wash: 26, obligWater: 2.0, lethalDry: 9.5,
  o2PerMol: 1.10, mjPerKg: 18.17,           // one kind of food: CH2.05O0.83, 14.1 MJ per kg of oxygen burned
  gut: 0.95,
  // air
  homeM3: 12000, farmM3: 10000, leakPerDay: 0.0005,
  o2Set: 21.2, farmCo2Set: 0.12, o2Tank: 1500, co2Tank: 600, n2Tank: 2500,
  scrubKgDay: 130, scrubRef: 0.3, scrubKwhKg: 3.5,
  o2MakerKgDay: 130, electroKwhKg: 6.4, concentrateKwhKg: 0.6,
  // water
  cleanTank: 60000, recovery: 0.98, recycleKgDay: 5200, recycleKwhKg: 0.06,
  wellKgDay: 1100, wellKwhKg: 0.63,
  // farm
  ledUmolJ: 3.0, tiers: 4,
  // power
  reactors: 10, reactorKw: 40, solarM2: 27000, solarEff: 0.27, batteryKwh: 9000, batteryKgKwh: 1 / 0.165,
  dustPerSol: 0.002, hotelKw: 130,
  // heat
  homeKwhK: 120, farmKwhK: 90, homeUa: 0.6, farmUa: 0.5, ground: -60, coolCop: 14,
};

export const WHY = [
  ['Oxygen one adult uses', '0.89 kg a day', 'crew'], ['Breathed-out CO₂', '1.08 kg a day', 'crew'], ['Water to drink and cook', '3.56 kg a day', 'water'],
  ['Water to wash and flush', '26 kg a day', 'water'], ['Water recovered', '98%', 'recycle'], ['NASA’s CO₂ limit', '0.4 kPa for an hour', 'co2'],
  ['Farm to feed one person', '40 to 50 m²', 'crops'], ['Crop growth', 'light, CO₂ and age', 'mec'], ['Best farm lamps', '3.2 µmol per joule', 'led'],
  ['One reactor', '40 kW, under 6 tonnes', 'fission'], ['Batteries', '165 Wh per kg', 'power'], ['Sunlight through dust', 'NASA’s 1990 tables', 'sun'],
  ['A planet-wide dust storm', '1 Mars year in 4', 'storm'], ['Melting buried ice', '10 kW for 380 litres a day', 'well'], ['Fire limit for oxygen', '30% of the air', 'mit'],
  ['Starvation', 'fatal BMI 11 to 13', 'starve'], ['Air leak, tank sizes, repair times, heat stored in walls', 'estimates', 'est'],
];

// f(sun angle 0..85 step 5) for a set of dust thicknesses, ground albedo 0.1 (TM-103623)
export const SUNTABLE = { tau: [0.1, 0.3, 0.5, 0.7, 1, 1.5, 2, 2.5, 3, 3.6, 4, 5, 6], f: [
  [.883,.883,.883,.882,.881,.88,.879,.877,.875,.872,.868,.862,.855,.844,.83,.804,.757,.64],
  [.848,.848,.847,.845,.842,.839,.835,.831,.826,.818,.806,.791,.773,.747,.712,.656,.571,.433],
  [.813,.813,.811,.808,.804,.799,.793,.786,.778,.765,.748,.727,.701,.667,.619,.551,.462,.351],
  [.778,.777,.775,.771,.766,.759,.752,.743,.732,.716,.695,.669,.638,.6,.546,.474,.393,.306],
  [.728,.727,.724,.719,.712,.704,.694,.683,.669,.649,.623,.593,.557,.514,.459,.392,.324,.261],
  [.649,.648,.644,.638,.63,.619,.607,.593,.576,.553,.524,.492,.455,.412,.364,.312,.26,.215],
  [.578,.576,.572,.566,.557,.546,.532,.517,.498,.474,.445,.413,.377,.338,.298,.257,.217,.182],
  [.514,.512,.508,.502,.493,.481,.467,.451,.432,.409,.381,.351,.319,.285,.252,.219,.187,.157],
  [.457,.456,.452,.445,.436,.425,.411,.395,.376,.354,.329,.301,.273,.244,.216,.188,.162,.137],
  [.395,.393,.389,.384,.376,.365,.352,.337,.319,.299,.277,.253,.23,.206,.182,.16,.138,.117],
  [.363,.361,.357,.352,.344,.334,.321,.307,.29,.271,.251,.229,.208,.187,.166,.146,.127,.107],
  [.289,.288,.285,.28,.273,.264,.253,.241,.227,.212,.196,.179,.162,.146,.131,.116,.101,.086],
  [.229,.227,.224,.22,.215,.209,.2,.189,.178,.166,.154,.141,.128,.116,.104,.093,.081,.069]] };

// Modified Energy Cascade. ta and cqy hold [coefficient, power of light, power of CO2].
export const CROPS = {
  wheat: { name: 'Wheat', fit: 1, ppf: 700, hours: 20, cue: .64, tQ: 33, tM: 62, tE: 34, n: 1, xf: 1, qmin: .01, wet: 4.7, kcal: 3390,
    ta: [[95488,-1,-1],[1068.6,-1,0],[15.977,0,0],[.3419,1,-1],[.00019733,1,0],[-.00019076,2,-1]],
    cqy: [[.044793,0,0],[5.1583e-5,0,1],[-2.0724e-8,0,2],[-5.1946e-6,1,0],[-4.9303e-12,2,1],[2.2255e-15,2,2]] },
  potato: { name: 'Potato', fit: 1, ppf: 650, hours: 14, cue: .625, tQ: 75, tM: 132, tE: 45, n: 2, xf: 1, qmin: .02, wet: 4.0, kcal: 770,
    ta: [[657730,-1,-1],[8562.6,-1,0],[.042749,1,0],[8.8437e-7,1,1],[-1.7905e-5,2,0]],
    cqy: [[.046929,0,0],[5.091e-5,0,1],[-2.1878e-8,0,2],[4.3976e-15,1,3],[-1.5272e-11,2,1],[-1.9602e-14,3,0]] },
  soy: { name: 'Soybean', fit: .62, ppf: 650, hours: 14, cue: .65, tQ: 48, tM: 86, tE: 46, n: 1.5, xf: .95, qmin: .02, wet: 4.7, kcal: 4460,
    ta: [[6797800,-1,-1],[-4365.8,-1,0],[1.5573,-1,1],[-43260,0,-1],[33.959,0,0],[112.63,1,-1],[-4.911e-9,1,2],[-.13637,2,-1],[6.6918e-5,3,-1],[-2.1367e-8,3,0],[1.5467e-11,3,1]],
    cqy: [[.041513,0,0],[5.1157e-5,0,1],[-2.0992e-8,0,2],[4.0864e-8,1,1],[-2.1582e-8,2,0],[-1.0468e-10,2,1],[4.8541e-14,3,1],[3.9259e-21,3,3]] },
  lettuce: { name: 'Lettuce', fit: 1, ppf: 300, hours: 16, cue: .625, tQ: 31, tM: 28, tE: 1, n: 2.5, xf: .95, qmin: 0, wet: 2.1, kcal: 150,
    ta: [[10289,-1,0],[-3.7018,-1,1],[3.6648e-7,-1,3],[1.7571,0,0],[2.3127e-6,0,2],[1.876,1,-1]],
    cqy: [[.044763,0,0],[5.163e-5,0,1],[-2.075e-8,0,2],[-1.1701e-5,1,0],[-1.9731e-11,2,1],[8.9265e-15,2,2]] },
};
export const cropPoly = (terms, p, c) => { let s = 0; for (const [k, a, b] of terms) s += k * p ** a * c ** b; return s; };
