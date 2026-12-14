const prisma = require('../db/prisma');
const { seedTransitDatabase } = require('../controllers/transitController');

const MRT_FARE_TABLE = [17, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40, 42, 45];
const BTS_FARE_TABLE = [17, 17, 19, 22, 24, 27, 29, 32, 34, 37, 39, 42, 44, 45];

const calculateFareFromRules = (fareType, stops, groupedRules) => {
  const s = Math.max(0, Number(stops) || 0);
  const rules = groupedRules?.[fareType];
  if (Array.isArray(rules) && rules.length > 0) {
    const sorted = [...rules].sort((a, b) => a.stops - b.stops);
    const exact = sorted.find((r) => r.stops === s);
    if (exact) return exact.fare;
    const capRule = sorted.find((r) => r.isCap && s >= r.stops);
    if (capRule) return capRule.fare;
    const lower = sorted.filter((r) => r.stops <= s);
    if (lower.length > 0) return lower[lower.length - 1].fare;
    return sorted[0].fare;
  }
  if (fareType === 'GOLD') return 16;
  if (fareType === 'MRT') return s >= 12 ? 45 : MRT_FARE_TABLE[s];
  return s >= 13 ? 45 : BTS_FARE_TABLE[s];
};

const getIntraLineTransferNote = (lineId, prevCode, junctionCode, nextCode) => {
  if (lineId === 'mrt-blue' && junctionCode === 'BL01') {
    if (prevCode === 'BL02' && nextCode === 'BL32') return 'BL01_UPPER_TO_HUALAMPHONG';
    if (prevCode === 'BL02' && nextCode === 'BL33') return 'BL01_UPPER_TO_LAKSONG';
    if ((prevCode === 'BL32' || prevCode === 'BL33') && nextCode === 'BL02') return 'BL01_LOWER_TO_UPPER';
  }
  if (lineId === 'bts-pink' && junctionCode === 'PK10') {
    if ((prevCode === 'PK09' || prevCode === 'PK11') && nextCode === 'MT01') return 'PK10_TO_BRANCH';
    if (prevCode === 'MT01' && (nextCode === 'PK09' || nextCode === 'PK11')) return 'PK10_TO_MAIN';
  }
  return null;
};

const transitService = {
  async calculateOfficialRoute({ fromLineId, fromCode, toLineId, toCode }) {
    await seedTransitDatabase();

    const [lines, fareRules, interchanges, settingRow] = await Promise.all([
      prisma.transitLine.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          stations: { orderBy: { sortOrder: 'asc' } },
        },
      }),
      prisma.transitFareRule.findMany({
        orderBy: [{ fareType: 'asc' }, { stops: 'asc' }],
      }),
      prisma.transitInterchange.findMany({ orderBy: { id: 'asc' } }),
      prisma.systemSetting.findUnique({ where: { key: 'transitFareMode' } }).catch(() => null),
    ]);

    const fareMode = settingRow?.value === 'separate' ? 'separate' : 'combined';

    const groupedRules = {};
    for (const r of fareRules) {
      if (!groupedRules[r.fareType]) groupedRules[r.fareType] = [];
      groupedRules[r.fareType].push(r);
    }

    const lineMap = new Map(lines.map((l) => [l.id, l]));
    const fromLine = lineMap.get(fromLineId);
    const toLine = lineMap.get(toLineId);
    if (!fromLine || !toLine) {
      throw new Error('Invalid transit line selected');
    }

    const stationLookup = new Map();
    for (const line of lines) {
      for (const st of line.stations) {
        stationLookup.set(`${line.id}::${st.code}`, { line, station: st });
      }
    }

    const startKey = `${fromLineId}::${fromCode}`;
    const endKey = `${toLineId}::${toCode}`;
    if (!stationLookup.has(startKey) || !stationLookup.has(endKey)) {
      throw new Error('Invalid transit station selected');
    }

    if (startKey === endKey) {
      const st = stationLookup.get(startKey).station;
      const fare = calculateFareFromRules(fromLine.fareType, 0, groupedRules);
      return {
        totalFare: fare,
        totalStops: 0,
        transferCount: 0,
        title: `ค่ารถไฟฟ้า ${fromLine.operator} ${fromLine.shortTh} (${st.name} → ${st.name})`,
      };
    }

    const adj = new Map();
    const addEdge = (u, v, meta) => {
      if (!adj.has(u)) adj.set(u, []);
      adj.get(u).push({ to: v, ...meta });
    };

    for (const line of lines) {
      const breakSet = new Set(Array.isArray(line.breakAfter) ? line.breakAfter : []);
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

    for (const ic of interchanges) {
      const a = `${ic.fromLineId}::${ic.fromStationCode}`;
      const b = `${ic.toLineId}::${ic.toStationCode}`;
      if (!stationLookup.has(a) || !stationLookup.has(b)) continue;
      const weight = ic.transferType === 'same_system' ? 0.25 : 2.5;
      addEdge(a, b, { weight, isTransfer: true, transferType: ic.transferType });
      addEdge(b, a, { weight, isTransfer: true, transferType: ic.transferType });
    }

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

    if (!prev.has(endKey)) {
      throw new Error('No transit route found between selected stations');
    }

    const steps = [];
    let cur = endKey;
    while (cur !== startKey) {
      const p = prev.get(cur);
      steps.unshift({ from: p.from, to: cur, edge: p.edge });
      cur = p.from;
    }

    const legs = [];
    let currentLeg = null;
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const fromInfo = stationLookup.get(step.from);
      const toInfo = stationLookup.get(step.to);

      if (step.edge.isTransfer) {
        if (currentLeg) {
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
          };
        } else {
          currentLeg.toStation = toInfo.station;
          currentLeg.stops += 1;
        }

        const nextStep = steps[i + 1];
        if (nextStep && !nextStep.edge.isTransfer) {
          const nextToInfo = stationLookup.get(nextStep.to);
          if (nextToInfo && nextToInfo.line.id === toInfo.line.id) {
            const intra = getIntraLineTransferNote(toInfo.line.id, fromInfo.station.code, toInfo.station.code, nextToInfo.station.code);
            if (intra) {
              legs.push(currentLeg);
              currentLeg = null;
            }
          }
        }
      }
    }
    if (currentLeg) legs.push(currentLeg);

    if (legs.length === 0) {
      const fare = calculateFareFromRules(fromLine.fareType, 0, groupedRules);
      const s1 = stationLookup.get(startKey).station;
      const s2 = stationLookup.get(endKey).station;
      return {
        totalFare: fare,
        totalStops: 0,
        transferCount: 1,
        title: `ค่ารถไฟฟ้า ${s1.name} → ${s2.name}`,
      };
    }

    const totalStops = legs.reduce((sum, l) => sum + l.stops, 0);
    const transferCount = Math.max(0, legs.length - 1);
    let totalFare = 0;

    if (fareMode === 'combined') {
      const isGoldOnly = legs.every((l) => l.line.fareType === 'GOLD');
      const fareType = isGoldOnly ? 'GOLD' : (legs.every((l) => l.line.operator === 'MRT') ? 'MRT' : 'BTS');
      totalFare = calculateFareFromRules(fareType, totalStops, groupedRules);
    } else {
      let seg = null;
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        if (!seg) {
          seg = {
            operator: leg.line.operator,
            fareType: leg.line.fareType,
            stops: leg.stops,
            isGoldOnly: leg.line.fareType === 'GOLD',
          };
        } else {
          seg.stops += leg.stops;
          if (leg.line.fareType !== 'GOLD') {
            seg.isGoldOnly = false;
            seg.fareType = leg.line.operator === 'MRT' ? 'MRT' : 'BTS';
          }
        }
        const nextLeg = legs[i + 1];
        if (!nextLeg || nextLeg.line.operator !== leg.line.operator) {
          totalFare += calculateFareFromRules(seg.isGoldOnly ? 'GOLD' : seg.fareType, seg.stops, groupedRules);
          seg = null;
        }
      }
      if (seg) {
        totalFare += calculateFareFromRules(seg.isGoldOnly ? 'GOLD' : seg.fareType, seg.stops, groupedRules);
      }
    }

    const firstLeg = legs[0];
    const lastLeg = legs[legs.length - 1];
    const title = transferCount === 0
      ? `ค่ารถไฟฟ้า ${firstLeg.line.operator} ${firstLeg.line.shortTh} (${firstLeg.fromStation.name} → ${firstLeg.toStation.name})`
      : `ค่ารถไฟฟ้า ${firstLeg.fromStation.name} → ${lastLeg.toStation.name} (เปลี่ยนสาย ${transferCount} ครั้ง)`;

    return { totalFare, totalStops, transferCount, title };
  },
};

module.exports = transitService;
