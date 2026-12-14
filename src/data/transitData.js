// Complete Bangkok BTS & MRT station network data + shortest-path stop counter & fare calculator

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
