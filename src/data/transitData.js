// Complete Bangkok BTS & MRT station network data + shortest-path stop counter & fare calculator

export const LINE_TIME_PER_STATION = {
  'bts-light-green': 2.1,
  'bts-dark-green': 2.1,
  'mrt-blue': 2.1,
  'mrt-purple': 2.3,
  'bts-yellow': 2.4,
  'bts-pink': 2.4,
  'bts-gold': 2.5,
  ARL: 3.8,
  SRT_RED: 3.5,
};

export const TRANSFER_TIME = {
  SAME_STATION_PLATFORM: 3, // สยาม, ท่าพระ, เตาปูน, เมืองทองฯ
  SHORT_SKYWALK: 7,         // อโศก, หมอชิต, ศาลาแดง, บางหว้า, สำโรง, วัดพระศรีฯ, กรุงธนบุรี
  LONG_SKYWALK: 11,         // ห้าแยกลาดพร้าว, ลาดพร้าว, ศูนย์ราชการนนทบุรี
};

export function isCurrentPeakHour(date = new Date()) {
  const day = date.getDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return false;
  const totalMins = date.getHours() * 60 + date.getMinutes();
  const morningPeak = totalMins >= 7 * 60 && totalMins <= 9 * 60 + 30;
  const eveningPeak = totalMins >= 16 * 60 + 30 && totalMins <= 19 * 60 + 30;
  return morningPeak || eveningPeak;
}

export function formatTravelTime(minutes, language = 'th') {
  const mins = Math.max(0, Math.round(Number(minutes) || 0));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (language === 'th') {
      return m > 0 ? `~${h} ชม. ${m} นาที` : `~${h} ชม.`;
    }
    return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
  }
  return language === 'th' ? `~${mins} นาที` : `~${mins} min`;
}

export function calculateTravelTime(legs, isPeakHour = false) {
  const initialWait = isPeakHour ? 2.5 : 4.0;
  if (!Array.isArray(legs) || legs.length === 0) return Math.round(initialWait);

  let totalMinutes = initialWait;
  legs.forEach((leg, index) => {
    const perStation = leg.line?.minutesPerStation ?? LINE_TIME_PER_STATION[leg.line?.id] ?? 2.1;
    totalMinutes += (leg.stops || 0) * perStation;
    if (index < legs.length - 1 && leg.transferAfter) {
      const tMins = leg.transferAfter.transferMinutes
        ?? (leg.transferAfter.transferType === 'same_system'
          ? TRANSFER_TIME.SAME_STATION_PLATFORM
          : TRANSFER_TIME.SHORT_SKYWALK);
      totalMinutes += tMins;
    }
  });

  return Math.round(totalMinutes);
}

export const TRANSIT_OPERATORS = [
  { id: 'BTS', label: 'BTS' },
  { id: 'MRT', label: 'MRT' },
];

export const TRANSIT_LINES = {
  BTS: [
    {
      id: 'bts-light-green',
      operator: 'BTS',
      nameTh: 'สายสีเขียวอ่อน (สุขุมวิท)',
      nameEn: 'Light Green Line (Sukhumvit)',
      shortTh: 'สายสีเขียวอ่อน',
      color: '#79B729',
      fareType: 'BTS',
      stations: [
        { code: 'N24', name: 'คูคต' },
        { code: 'N23', name: 'แยก คปอ.' },
        { code: 'N22', name: 'พิพิธภัณฑ์กองทัพอากาศ' },
        { code: 'N21', name: 'โรงพยาบาลภูมิพลอดุลยเดช' },
        { code: 'N20', name: 'สะพานใหม่' },
        { code: 'N19', name: 'สายหยุด' },
        { code: 'N18', name: 'พหลโยธิน 59' },
        { code: 'N17', name: 'วัดพระศรีมหาธาตุ' },
        { code: 'N16', name: 'กรมทหารราบที่ 11' },
        { code: 'N15', name: 'บางบัว' },
        { code: 'N14', name: 'กรมป่าไม้' },
        { code: 'N13', name: 'มหาวิทยาลัยเกษตรศาสตร์' },
        { code: 'N12', name: 'เสนานิคม' },
        { code: 'N11', name: 'รัชโยธิน' },
        { code: 'N10', name: 'พหลโยธิน 24' },
        { code: 'N9', name: 'ห้าแยกลาดพร้าว' },
        { code: 'N8', name: 'หมอชิต' },
        { code: 'N7', name: 'สะพานควาย' },
        { code: 'N5', name: 'อารีย์' },
        { code: 'N4', name: 'สนามเป้า' },
        { code: 'N3', name: 'อนุสาวรีย์ชัยสมรภูมิ' },
        { code: 'N2', name: 'พญาไท' },
        { code: 'N1', name: 'ราชเทวี' },
        { code: 'CEN', name: 'สยาม' },
        { code: 'E1', name: 'ชิดลม' },
        { code: 'E2', name: 'เพลินจิต' },
        { code: 'E3', name: 'นานา' },
        { code: 'E4', name: 'อโศก' },
        { code: 'E5', name: 'พร้อมพงษ์' },
        { code: 'E6', name: 'ทองหล่อ' },
        { code: 'E7', name: 'เอกมัย' },
        { code: 'E8', name: 'พระโขนง' },
        { code: 'E9', name: 'อ่อนนุช' },
        { code: 'E10', name: 'บางจาก' },
        { code: 'E11', name: 'ปุณณวิถี' },
        { code: 'E12', name: 'อุดมสุข' },
        { code: 'E13', name: 'บางนา' },
        { code: 'E14', name: 'แบริ่ง' },
        { code: 'E15', name: 'สำโรง' },
        { code: 'E16', name: 'ปู่เจ้า' },
        { code: 'E17', name: 'ช้างเอราวัณ' },
        { code: 'E18', name: 'โรงเรียนนายเรือ' },
        { code: 'E19', name: 'ปากน้ำ' },
        { code: 'E20', name: 'ศรีนครินทร์' },
        { code: 'E21', name: 'แพรกษา' },
        { code: 'E22', name: 'สายลวด' },
        { code: 'E23', name: 'เคหะฯ' },
      ],
    },
    {
      id: 'bts-dark-green',
      operator: 'BTS',
      nameTh: 'สายสีเขียวเข้ม (สีลม)',
      nameEn: 'Dark Green Line (Silom)',
      shortTh: 'สายสีเขียวเข้ม',
      color: '#00817D',
      fareType: 'BTS',
      stations: [
        { code: 'W1', name: 'สนามกีฬาแห่งชาติ' },
        { code: 'CEN', name: 'สยาม' },
        { code: 'S1', name: 'ราชดำริ' },
        { code: 'S2', name: 'ศาลาแดง' },
        { code: 'S3', name: 'ช่องนนทรี' },
        { code: 'S4', name: 'เซนต์หลุยส์' },
        { code: 'S5', name: 'สุรศักดิ์' },
        { code: 'S6', name: 'สะพานตากสิน' },
        { code: 'S7', name: 'กรุงธนบุรี' },
        { code: 'S8', name: 'วงเวียนใหญ่' },
        { code: 'S9', name: 'โพธิ์นิมิตร' },
        { code: 'S10', name: 'ตลาดพลู' },
        { code: 'S11', name: 'วุฒากาศ' },
        { code: 'S12', name: 'บางหว้า' },
      ],
    },
    {
      id: 'bts-yellow',
      operator: 'BTS',
      nameTh: 'สายสีเหลือง',
      nameEn: 'Yellow Line',
      shortTh: 'สายสีเหลือง',
      color: '#EAB308',
      fareType: 'BTS',
      stations: [
        { code: 'YL01', name: 'ลาดพร้าว' },
        { code: 'YL02', name: 'ภาวนา' },
        { code: 'YL03', name: 'โชคชัย 4' },
        { code: 'YL04', name: 'ลาดพร้าว 71' },
        { code: 'YL05', name: 'ลาดพร้าว 83' },
        { code: 'YL06', name: 'มหาดไทย' },
        { code: 'YL07', name: 'ลาดพร้าว 101' },
        { code: 'YL08', name: 'บางกะปิ' },
        { code: 'YL09', name: 'แยกลำสาลี' },
        { code: 'YL10', name: 'ศรีกรีฑา' },
        { code: 'YL11', name: 'หัวหมาก' },
        { code: 'YL12', name: 'กลันตัน' },
        { code: 'YL13', name: 'ศรีนุช' },
        { code: 'YL14', name: 'ศรีนครินทร์ 38' },
        { code: 'YL15', name: 'สวนหลวง ร.9' },
        { code: 'YL16', name: 'ศรีอุดม' },
        { code: 'YL17', name: 'ศรีเอี่ยม' },
        { code: 'YL18', name: 'ศรีลาซาล' },
        { code: 'YL19', name: 'ศรีแบริ่ง' },
        { code: 'YL20', name: 'ศรีด่าน' },
        { code: 'YL21', name: 'ศรีเทพา' },
        { code: 'YL22', name: 'ทิพวัล' },
        { code: 'YL23', name: 'สำโรง' },
      ],
    },
    {
      id: 'bts-pink',
      operator: 'BTS',
      nameTh: 'สายสีชมพู',
      nameEn: 'Pink Line',
      shortTh: 'สายสีชมพู',
      color: '#EC4899',
      fareType: 'BTS',
      // Branch at PK10 -> MT01 -> MT02
      extraEdges: [['PK10', 'MT01']],
      breakAfter: ['PK30'],
      stations: [
        { code: 'PK01', name: 'ศูนย์ราชการนนทบุรี' },
        { code: 'PK02', name: 'แคราย' },
        { code: 'PK03', name: 'สนามบินน้ำ' },
        { code: 'PK04', name: 'สามัคคี' },
        { code: 'PK05', name: 'กรมชลประทาน' },
        { code: 'PK06', name: 'แยกปากเกร็ด' },
        { code: 'PK07', name: 'เลี่ยงเมืองปากเกร็ด' },
        { code: 'PK08', name: 'แจ้งวัฒนะ-ปากเกร็ด 28' },
        { code: 'PK09', name: 'ศรีรัช' },
        { code: 'PK10', name: 'เมืองทองธานี' },
        { code: 'PK11', name: 'แจ้งวัฒนะ 14' },
        { code: 'PK12', name: 'ศูนย์ราชการเฉลิมพระเกียรติ' },
        { code: 'PK13', name: 'โทรคมนาคมแห่งชาติ' },
        { code: 'PK14', name: 'หลักสี่' },
        { code: 'PK15', name: 'ราชภัฏพระนคร' },
        { code: 'PK16', name: 'วัดพระศรีมหาธาตุ' },
        { code: 'PK17', name: 'รามอินทรา 3' },
        { code: 'PK18', name: 'ลาดปลาเค้า' },
        { code: 'PK19', name: 'รามอินทรา กม.4' },
        { code: 'PK20', name: 'มัยลาภ' },
        { code: 'PK21', name: 'วัชรพล' },
        { code: 'PK22', name: 'รามอินทรา กม.6' },
        { code: 'PK23', name: 'คู้บอน' },
        { code: 'PK24', name: 'รามอินทรา กม.9' },
        { code: 'PK25', name: 'วงแหวนรามอินทรา' },
        { code: 'PK26', name: 'นพรัตน์' },
        { code: 'PK27', name: 'บางชัน' },
        { code: 'PK28', name: 'เศรษฐบุตรบำเพ็ญ' },
        { code: 'PK29', name: 'ตลาดมีนบุรี' },
        { code: 'PK30', name: 'มีนบุรี' },
        { code: 'MT01', name: 'อิมแพ็ค เมืองทองธานี' },
        { code: 'MT02', name: 'ทะเลสาบเมืองทองธานี' },
      ],
    },
    {
      id: 'bts-gold',
      operator: 'BTS',
      nameTh: 'สายสีทอง',
      nameEn: 'Gold Line',
      shortTh: 'สายสีทอง',
      color: '#B48A3E',
      fareType: 'GOLD',
      stations: [
        { code: 'G1', name: 'กรุงธนบุรี' },
        { code: 'G2', name: 'เจริญนคร' },
        { code: 'G3', name: 'คลองสาน' },
      ],
    },
  ],
  MRT: [
    {
      id: 'mrt-blue',
      operator: 'MRT',
      nameTh: 'สายสีน้ำเงิน',
      nameEn: 'Blue Line',
      shortTh: 'สายสีน้ำเงิน',
      color: '#1E40AF',
      fareType: 'MRT',
      // Loop intersection at BL01 (Tha Phra): BL32 <-> BL01 <-> BL33, and BL01 <-> BL02
      extraEdges: [
        ['BL32', 'BL01'],
        ['BL01', 'BL33'],
      ],
      breakAfter: ['BL32'],
      stations: [
        { code: 'BL01', name: 'ท่าพระ' },
        { code: 'BL02', name: 'จรัญฯ 13' },
        { code: 'BL03', name: 'ไฟฉาย' },
        { code: 'BL04', name: 'บางขุนนนท์' },
        { code: 'BL05', name: 'บางยี่ขัน' },
        { code: 'BL06', name: 'สิรินธร' },
        { code: 'BL07', name: 'บางพลัด' },
        { code: 'BL08', name: 'บางอ้อ' },
        { code: 'BL09', name: 'บางโพ' },
        { code: 'BL10', name: 'เตาปูน' },
        { code: 'BL11', name: 'บางซื่อ' },
        { code: 'BL12', name: 'กำแพงเพชร' },
        { code: 'BL13', name: 'สวนจตุจักร' },
        { code: 'BL14', name: 'พหลโยธิน' },
        { code: 'BL15', name: 'ลาดพร้าว' },
        { code: 'BL16', name: 'รัชดาภิเษก' },
        { code: 'BL17', name: 'สุทธิสาร' },
        { code: 'BL18', name: 'ห้วยขวาง' },
        { code: 'BL19', name: 'ศูนย์วัฒนธรรมแห่งประเทศไทย' },
        { code: 'BL20', name: 'พระราม 9' },
        { code: 'BL21', name: 'เพชรบุรี' },
        { code: 'BL22', name: 'สุขุมวิท' },
        { code: 'BL23', name: 'ศูนย์การประชุมแห่งชาติสิริกิติ์' },
        { code: 'BL24', name: 'คลองเตย' },
        { code: 'BL25', name: 'ลุมพินี' },
        { code: 'BL26', name: 'สีลม' },
        { code: 'BL27', name: 'สามย่าน' },
        { code: 'BL28', name: 'หัวลำโพง' },
        { code: 'BL29', name: 'วัดมังกร' },
        { code: 'BL30', name: 'สามยอด' },
        { code: 'BL31', name: 'สนามไชย' },
        { code: 'BL32', name: 'อิสรภาพ' },
        { code: 'BL33', name: 'บางไผ่' },
        { code: 'BL34', name: 'บางหว้า' },
        { code: 'BL35', name: 'เพชรเกษม 48' },
        { code: 'BL36', name: 'ภาษีเจริญ' },
        { code: 'BL37', name: 'บางแค' },
        { code: 'BL38', name: 'หลักสอง' },
      ],
    },
    {
      id: 'mrt-purple',
      operator: 'MRT',
      nameTh: 'สายสีม่วง',
      nameEn: 'Purple Line',
      shortTh: 'สายสีม่วง',
      color: '#7E22CE',
      fareType: 'MRT',
      stations: [
        { code: 'PP01', name: 'คลองบางไผ่' },
        { code: 'PP02', name: 'ตลาดบางใหญ่' },
        { code: 'PP03', name: 'สามแยกบางใหญ่' },
        { code: 'PP04', name: 'บางพลู' },
        { code: 'PP05', name: 'บางรักใหญ่' },
        { code: 'PP06', name: 'บางรักน้อยท่าอิฐ' },
        { code: 'PP07', name: 'ไทรม้า' },
        { code: 'PP08', name: 'สะพานพระนั่งเกล้า' },
        { code: 'PP09', name: 'แยกนนทบุรี 1' },
        { code: 'PP10', name: 'บางกระสอ' },
        { code: 'PP11', name: 'ศูนย์ราชการนนทบุรี' },
        { code: 'PP12', name: 'กระทรวงสาธารณสุข' },
        { code: 'PP13', name: 'แยกติวานนท์' },
        { code: 'PP14', name: 'วงศ์สว่าง' },
        { code: 'PP15', name: 'บางซ่อน' },
        { code: 'PP16', name: 'เตาปูน' },
      ],
    },
  ],
};

// Fare tables per stop count
const MRT_FARE_TABLE = [17, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40, 42, 45];
const BTS_FARE_TABLE = [17, 17, 19, 22, 24, 27, 29, 32, 34, 37, 39, 42, 44, 45];

/**
 * Computes shortest number of station hops between two station codes on a line
 * using BFS (handles MRT Blue Line loop at BL01 and Pink Line branch at PK10).
 */
export function calculateStationCount(line, fromCode, toCode) {
  if (!line || !fromCode || !toCode) return 0;
  if (fromCode === toCode) return 0;

  const adj = new Map();
  const addEdge = (a, b) => {
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a).add(b);
    adj.get(b).add(a);
  };

  const breakSet = new Set(line.breakAfter || []);
  for (let i = 0; i < line.stations.length - 1; i++) {
    const cur = line.stations[i].code;
    const next = line.stations[i + 1].code;
    if (!breakSet.has(cur)) {
      addEdge(cur, next);
    }
  }

  if (Array.isArray(line.extraEdges)) {
    for (const [a, b] of line.extraEdges) {
      addEdge(a, b);
    }
  }

  const visited = new Set([fromCode]);
  const queue = [[fromCode, 0]];
  while (queue.length > 0) {
    const [node, dist] = queue.shift();
    if (node === toCode) return dist;
    const neighbors = adj.get(node);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([next, dist + 1]);
      }
    }
  }
  return 0;
}

/**
 * Calculates fare (THB) from line & number of stations using DB fareRules if available,
 * falling back to the built-in table when offline.
 */
export function calculateTransitFare(line, stationCount, fareRules = null) {
  if (!line) return 0;
  const stops = Math.max(0, Number(stationCount) || 0);

  // Use database fare rules when available
  const rules = fareRules?.[line.fareType];
  if (Array.isArray(rules) && rules.length > 0) {
    const sorted = [...rules].sort((a, b) => a.stops - b.stops);
    const exact = sorted.find((r) => r.stops === stops);
    if (exact) return exact.fare;
    // Otherwise use cap rule or highest stops rule <= stops
    const capRule = sorted.find((r) => r.isCap && stops >= r.stops);
    if (capRule) return capRule.fare;
    const lowerRules = sorted.filter((r) => r.stops <= stops);
    if (lowerRules.length > 0) return lowerRules[lowerRules.length - 1].fare;
    return sorted[0].fare;
  }

  if (line.fareType === 'GOLD') {
    return 16;
  }
  if (line.fareType === 'MRT') {
    return stops >= 12 ? 45 : MRT_FARE_TABLE[stops];
  }
  return stops >= 13 ? 45 : BTS_FARE_TABLE[stops];
}

export const TRANSIT_INTERCHANGES = [
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'CEN',
    toLineId: 'bts-dark-green',
    toStationCode: 'CEN',
    transferType: 'same_system',
    transferMinutes: 3,
    walkingNote: 'เดินข้ามฝั่งชานชาลาภายในสถานีสยาม (ไม่ต้องแตะบัตรออก)',
  },
  {
    fromLineId: 'mrt-blue',
    fromStationCode: 'BL10',
    toLineId: 'mrt-purple',
    toStationCode: 'PP16',
    transferType: 'same_system',
    transferMinutes: 3,
    walkingNote: 'เปลี่ยนชั้นชานชาลาภายในสถานีเตาปูน (ไม่ต้องแตะบัตรออก)',
  },
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'N8',
    toLineId: 'mrt-blue',
    toStationCode: 'BL13',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินเชื่อมผ่านลานด้านบน (BTS หมอชิต ↔ MRT สวนจตุจักร)',
  },
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'N9',
    toLineId: 'mrt-blue',
    toStationCode: 'BL14',
    transferType: 'cross_system',
    transferMinutes: 11,
    walkingNote: 'เดินผ่าน Skywalk ใกล้เซ็นทรัล ลาดพร้าว (BTS ห้าแยกลาดพร้าว ↔ MRT พหลโยธิน)',
  },
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'E4',
    toLineId: 'mrt-blue',
    toStationCode: 'BL22',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินผ่าน Skywalk แยกอโศก–สุขุมวิท (BTS อโศก ↔ MRT สุขุมวิท)',
  },
  {
    fromLineId: 'bts-dark-green',
    fromStationCode: 'S2',
    toLineId: 'mrt-blue',
    toStationCode: 'BL26',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินผ่าน Skywalk สีลมคอมเพล็กซ์–สวนลุมพินี (BTS ศาลาแดง ↔ MRT สีลม)',
  },
  {
    fromLineId: 'mrt-blue',
    fromStationCode: 'BL15',
    toLineId: 'bts-yellow',
    toStationCode: 'YL01',
    transferType: 'cross_system',
    transferMinutes: 11,
    walkingNote: 'เดินเชื่อมผ่านอาคารจอดแล้วจรและทางเชื่อมยกระดับ (ลาดพร้าว)',
  },
  {
    fromLineId: 'bts-dark-green',
    fromStationCode: 'S12',
    toLineId: 'mrt-blue',
    toStationCode: 'BL34',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินเชื่อมผ่าน Skywalk ระดับเดียวกัน (บางหว้า)',
  },
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'E15',
    toLineId: 'bts-yellow',
    toStationCode: 'YL23',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินเชื่อมผ่าน Skywalk (สำโรง)',
  },
  {
    fromLineId: 'bts-light-green',
    fromStationCode: 'N17',
    toLineId: 'bts-pink',
    toStationCode: 'PK16',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินเชื่อมผ่าน Skywalk กลางวงเวียนหลักสี่ (วัดพระศรีมหาธาตุ)',
  },
  {
    fromLineId: 'mrt-purple',
    fromStationCode: 'PP11',
    toLineId: 'bts-pink',
    toStationCode: 'PK01',
    transferType: 'cross_system',
    transferMinutes: 11,
    walkingNote: 'เดินผ่าน Skywalk ประมาณ 300 เมตร แยกแคราย (ศูนย์ราชการนนทบุรี)',
  },
  {
    fromLineId: 'bts-dark-green',
    fromStationCode: 'S7',
    toLineId: 'bts-gold',
    toStationCode: 'G1',
    transferType: 'cross_system',
    transferMinutes: 7,
    walkingNote: 'เดินผ่าน Skywalk เชื่อมชานชาลา (กรุงธนบุรี)',
  },
];

/**
 * Multi-line Dijkstra router across all BTS & MRT lines and interchanges.
 * Returns optimal route with legs, transfers, travel time, and fare breakdown.
 */
export function findTransitRoute(linesByOperator, interchanges, fareRules, fromLineId, fromCode, toLineId, toCode, isPeakHour = false, fareMode = 'combined') {
  if (!linesByOperator || !fromLineId || !fromCode || !toLineId || !toCode) return null;

  const allLines = Object.values(linesByOperator).flat();
  const lineMap = new Map(allLines.map((l) => [l.id, l]));
  const fromLine = lineMap.get(fromLineId);
  const toLine = lineMap.get(toLineId);
  if (!fromLine || !toLine) return null;

  const stationLookup = new Map();
  for (const line of allLines) {
    for (const st of line.stations) {
      stationLookup.set(`${line.id}::${st.code}`, { line, station: st });
    }
  }

  const startKey = `${fromLineId}::${fromCode}`;
  const endKey = `${toLineId}::${toCode}`;
  if (!stationLookup.has(startKey) || !stationLookup.has(endKey)) return null;

  // Same line & same station
  if (startKey === endKey) {
    const fare = calculateTransitFare(fromLine, 0, fareRules);
    const st = stationLookup.get(startKey).station;
    return {
      totalStops: 0,
      transferCount: 0,
      totalFare: fare,
      legs: [{
        line: fromLine,
        fromStation: st,
        toStation: st,
        stops: 0,
        stations: [st],
        transferAfter: null,
      }],
      billingSegments: [{
        fareType: fromLine.fareType,
        operator: fromLine.operator,
        stops: 0,
        fare,
        lineNames: [fromLine.shortTh],
      }],
    };
  }

  // Build weighted adjacency graph
  const adj = new Map();
  const addEdge = (u, v, meta) => {
    if (!adj.has(u)) adj.set(u, []);
    adj.get(u).push({ to: v, ...meta });
  };

  for (const line of allLines) {
    const breakSet = new Set(line.breakAfter || []);
    for (let i = 0; i < line.stations.length - 1; i++) {
      const a = `${line.id}::${line.stations[i].code}`;
      const b = `${line.id}::${line.stations[i + 1].code}`;
      if (!breakSet.has(line.stations[i].code)) {
        addEdge(a, b, { weight: 1, isTransfer: false });
        addEdge(b, a, { weight: 1, isTransfer: false });
      }
    }
    if (Array.isArray(line.extraEdges)) {
      for (const [c1, c2] of line.extraEdges) {
        const a = `${line.id}::${c1}`;
        const b = `${line.id}::${c2}`;
        addEdge(a, b, { weight: 1, isTransfer: false });
        addEdge(b, a, { weight: 1, isTransfer: false });
      }
    }
  }

  const activeInterchanges = Array.isArray(interchanges) && interchanges.length > 0 ? interchanges : TRANSIT_INTERCHANGES;
  for (const ic of activeInterchanges) {
    const a = `${ic.fromLineId}::${ic.fromStationCode}`;
    const b = `${ic.toLineId}::${ic.toStationCode}`;
    if (!stationLookup.has(a) || !stationLookup.has(b)) continue;
    const weight = ic.transferType === 'same_system' ? 0.25 : 2.5;
    const transferMinutes = ic.transferMinutes ?? (ic.transferType === 'same_system' ? TRANSFER_TIME.SAME_STATION_PLATFORM : TRANSFER_TIME.SHORT_SKYWALK);
    addEdge(a, b, { weight, isTransfer: true, transferType: ic.transferType, transferMinutes, walkingNote: ic.walkingNote || '' });
    addEdge(b, a, { weight, isTransfer: true, transferType: ic.transferType, transferMinutes, walkingNote: ic.walkingNote || '' });
  }

  // Dijkstra
  const dist = new Map([[startKey, 0]]);
  const prev = new Map();
  const visited = new Set();
  const pq = [{ key: startKey, d: 0 }];

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { key: u, d } = pq.shift();
    if (visited.has(u)) continue;
    visited.add(u);
    if (u === endKey) break;

    for (const edge of adj.get(u) || []) {
      // Slightly prefer walking at the starting interchange instead of riding 1 unnecessary stop first
      const effectiveWeight = (edge.isTransfer && edge.transferType === 'cross_system' && u === startKey)
        ? 2.0
        : edge.weight;
      const nd = d + effectiveWeight;
      if (nd < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nd);
        prev.set(edge.to, { from: u, edge });
        pq.push({ key: edge.to, d: nd });
      }
    }
  }

  if (!prev.has(endKey)) return null;

  // Reconstruct step sequence
  const steps = [];
  let cur = endKey;
  while (cur !== startKey) {
    const p = prev.get(cur);
    steps.unshift({ from: p.from, to: cur, edge: p.edge });
    cur = p.from;
  }

  // Trim redundant leading/trailing transfer-only steps if user picked an interchange station on another line
  // Helper to detect intra-line platform transfers (e.g. MRT BL01 Tha Phra 3-way junction, Pink Line PK10 branch)
  const getIntraLineTransferNote = (lineId, prevCode, junctionCode, nextCode) => {
    if (lineId === 'mrt-blue' && junctionCode === 'BL01') {
      if (prevCode === 'BL02' && nextCode === 'BL32') {
        return 'เปลี่ยนขบวนที่ท่าพระ: ลงชานชาลาบน (ฝั่งจรัญฯ) → เดินลงชานชาลาล่าง มุ่งหน้าอิสรภาพ / หัวลำโพง (ไม่ต้องแตะบัตรออก)';
      }
      if (prevCode === 'BL02' && nextCode === 'BL33') {
        return 'เปลี่ยนขบวนที่ท่าพระ: ลงชานชาลาบน (ฝั่งจรัญฯ) → เดินลงชานชาลาล่าง มุ่งหน้าบางไผ่ / หลักสอง (ไม่ต้องแตะบัตรออก)';
      }
      if ((prevCode === 'BL32' || prevCode === 'BL33') && nextCode === 'BL02') {
        return 'เปลี่ยนขบวนที่ท่าพระ: ลงชานชาลาล่าง → เดินขึ้นชานชาลาบน มุ่งหน้าจรัญฯ 13 / เตาปูน (ไม่ต้องแตะบัตรออก)';
      }
    }
    if (lineId === 'bts-pink' && junctionCode === 'PK10') {
      if ((prevCode === 'PK09' || prevCode === 'PK11') && nextCode === 'MT01') {
        return 'เปลี่ยนขบวนที่เมืองทองธานี (PK10) เข้าสู่ส่วนต่อขยายอิมแพ็ค / ทะเลสาบเมืองทองฯ (ไม่ต้องแตะบัตรออก)';
      }
      if (prevCode === 'MT01' && (nextCode === 'PK09' || nextCode === 'PK11')) {
        return 'เปลี่ยนขบวนที่เมืองทองธานี (PK10) กลับสู่เส้นทางหลักสายสีชมพู (ไม่ต้องแตะบัตรออก)';
      }
    }
    return null;
  };

  // Group steps into line legs
  const legs = [];
  let currentLeg = null;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const fromInfo = stationLookup.get(step.from);
    const toInfo = stationLookup.get(step.to);

    if (step.edge.isTransfer) {
      if (currentLeg) {
        currentLeg.transferAfter = {
          transferType: step.edge.transferType,
          transferMinutes: step.edge.transferMinutes ?? (step.edge.transferType === 'same_system' ? TRANSFER_TIME.SAME_STATION_PLATFORM : TRANSFER_TIME.SHORT_SKYWALK),
          walkingNote: step.edge.walkingNote,
          fromStation: fromInfo.station,
          fromLine: fromInfo.line,
          toStation: toInfo.station,
          toLine: toInfo.line,
        };
        legs.push(currentLeg);
        currentLeg = null;
      }
    } else {
      if (!currentLeg) {
        currentLeg = {
          line: fromInfo.line,
          fromStation: fromInfo.station,
          toStation: toInfo.station,
          stops: 1,
          stations: [fromInfo.station, toInfo.station],
          transferAfter: null,
        };
      } else {
        currentLeg.toStation = toInfo.station;
        currentLeg.stops += 1;
        currentLeg.stations.push(toInfo.station);
      }

      // Check if the next step stays on the same line but requires an intra-line platform transfer (BL01 / PK10)
      const nextStep = steps[i + 1];
      if (nextStep && !nextStep.edge.isTransfer) {
        const nextToInfo = stationLookup.get(nextStep.to);
        if (nextToInfo && nextToInfo.line.id === toInfo.line.id) {
          const intraNote = getIntraLineTransferNote(
            toInfo.line.id,
            fromInfo.station.code,
            toInfo.station.code,
            nextToInfo.station.code
          );
          if (intraNote) {
            currentLeg.transferAfter = {
              transferType: 'same_system',
              transferMinutes: TRANSFER_TIME.SAME_STATION_PLATFORM,
              walkingNote: intraNote,
              fromStation: toInfo.station,
              fromLine: toInfo.line,
              toStation: toInfo.station,
              toLine: toInfo.line,
            };
            legs.push(currentLeg);
            currentLeg = null;
          }
        }
      }
    }
  }
  if (currentLeg) {
    legs.push(currentLeg);
  }

  // Fallback if user selected two interchange stations right across from each other (0 rail stops)
  if (legs.length === 0) {
    const fare = calculateTransitFare(fromLine, 0, fareRules);
    return {
      totalStops: 0,
      transferCount: 1,
      totalFare: fare,
      legs: [{
        line: fromLine,
        fromStation: stationLookup.get(startKey).station,
        toStation: stationLookup.get(endKey).station,
        stops: 0,
        stations: [stationLookup.get(startKey).station, stationLookup.get(endKey).station],
        transferAfter: null,
      }],
      billingSegments: [{
        fareType: fromLine.fareType,
        operator: fromLine.operator,
        stops: 0,
        fare,
        lineNames: [fromLine.shortTh],
      }],
    };
  }

  // Billing calculation based on Admin fareMode:
  // - 'combined': all stops across the entire trip count continuously (capped at 45 THB; Gold-only stays 16 THB)
  // - 'separate': BTS lines group together (capped 45 THB) and MRT lines group together (capped 45 THB); crossing BTS <-> MRT bills separately
  const billingSegments = [];
  const totalStops = legs.reduce((sum, l) => sum + l.stops, 0);

  if (fareMode === 'combined') {
    const isGoldOnly = legs.every((l) => l.line.fareType === 'GOLD');
    const primaryRef = isGoldOnly
      ? legs[0].line
      : (legs.every((l) => l.line.operator === 'MRT') ? legs[0].line : { fareType: 'BTS' });
    const combinedFare = calculateTransitFare(primaryRef, totalStops, fareRules);
    billingSegments.push({
      fareType: primaryRef.fareType,
      operator: Array.from(new Set(legs.map((l) => l.line.operator))).join('+'),
      stops: totalStops,
      fare: combinedFare,
      lineNames: Array.from(new Set(legs.map((l) => l.line.shortTh))),
    });
  } else {
    // 'separate' mode: consecutive legs within the same operator (BTS together, MRT together) combine stops; crossing BTS <-> MRT splits
    let seg = null;
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      if (!seg) {
        seg = {
          fareType: leg.line.fareType,
          operator: leg.line.operator,
          stops: leg.stops,
          lineNames: [leg.line.shortTh],
          lineRef: leg.line,
          isGoldOnly: leg.line.fareType === 'GOLD',
        };
      } else {
        seg.stops += leg.stops;
        if (leg.line.fareType !== 'GOLD') {
          seg.isGoldOnly = false;
          seg.fareType = leg.line.operator === 'MRT' ? 'MRT' : 'BTS';
          seg.lineRef = { fareType: seg.fareType };
        }
        if (!seg.lineNames.includes(leg.line.shortTh)) {
          seg.lineNames.push(leg.line.shortTh);
        }
      }

      const nextLeg = legs[i + 1];
      const sameOperatorNext = nextLeg && nextLeg.line.operator === leg.line.operator;
      if (!sameOperatorNext) {
        const ref = seg.isGoldOnly ? { fareType: 'GOLD' } : seg.lineRef;
        const fare = calculateTransitFare(ref, seg.stops, fareRules);
        billingSegments.push({
          fareType: ref.fareType,
          operator: seg.operator,
          stops: seg.stops,
          fare,
          lineNames: seg.lineNames,
        });
        seg = null;
      }
    }
    if (seg) {
      const ref = seg.isGoldOnly ? { fareType: 'GOLD' } : seg.lineRef;
      const fare = calculateTransitFare(ref, seg.stops, fareRules);
      billingSegments.push({
        fareType: ref.fareType,
        operator: seg.operator,
        stops: seg.stops,
        fare,
        lineNames: seg.lineNames,
      });
    }
  }

  // Attach per-leg ride minutes
  for (const leg of legs) {
    const perStation = leg.line?.minutesPerStation ?? LINE_TIME_PER_STATION[leg.line?.id] ?? 2.1;
    leg.rideMinutes = Math.round(leg.stops * perStation);
  }

  const transferCount = Math.max(0, legs.length - 1);
  const totalFare = billingSegments.reduce((sum, s) => sum + s.fare, 0);
  const estimatedMinutes = calculateTravelTime(legs, isPeakHour);
  const initialWaitMinutes = isPeakHour ? 2.5 : 4.0;

  return {
    totalStops,
    transferCount,
    totalFare,
    fareMode,
    estimatedMinutes,
    initialWaitMinutes,
    isPeakHour,
    legs,
    billingSegments,
  };
}
