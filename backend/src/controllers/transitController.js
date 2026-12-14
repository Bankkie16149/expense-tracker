const prisma = require('../db/prisma');
const { TRANSIT_SEED_LINES, TRANSIT_SEED_FARE_RULES, TRANSIT_SEED_INTERCHANGES } = require('../data/transitSeedData');

let seedingPromise = null;

const seedTransitDatabase = async () => {
  const lineCount = await prisma.transitLine.count();
  if (lineCount === 0) {
    for (const line of TRANSIT_SEED_LINES) {
      await prisma.transitLine.upsert({
        where: { id: line.id },
        update: {},
        create: {
          id: line.id,
          operator: line.operator,
          nameTh: line.nameTh,
          nameEn: line.nameEn,
          shortTh: line.shortTh,
          color: line.color,
          fareType: line.fareType,
          minutesPerStation: line.minutesPerStation ?? 2.1,
          extraEdges: line.extraEdges || undefined,
          breakAfter: line.breakAfter || undefined,
          sortOrder: line.sortOrder,
          isActive: true,
          stations: {
            create: line.stations.map((st, idx) => ({
              code: st.code,
              name: st.name,
              sortOrder: idx + 1,
            })),
          },
        },
      });
    }
  }

  const ruleCount = await prisma.transitFareRule.count();
  if (ruleCount === 0) {
    await prisma.transitFareRule.createMany({
      data: TRANSIT_SEED_FARE_RULES,
      skipDuplicates: true,
    });
  }

  const interchangeCount = await prisma.transitInterchange.count();
  if (interchangeCount === 0) {
    await prisma.transitInterchange.createMany({
      data: TRANSIT_SEED_INTERCHANGES,
      skipDuplicates: true,
    });
  }
};

const ensureTransitSeeded = async () => {
  if (!seedingPromise) {
    seedingPromise = seedTransitDatabase().catch((err) => {
      seedingPromise = null;
      throw err;
    });
  }
  return seedingPromise;
};

const transitController = {
  async getTransitNetwork(req, res, next) {
    try {
      await ensureTransitSeeded();

      const [lines, fareRules, interchanges] = await Promise.all([
        prisma.transitLine.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            stations: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                code: true,
                name: true,
                sortOrder: true,
              },
            },
          },
        }),
        prisma.transitFareRule.findMany({
          orderBy: [{ fareType: 'asc' }, { stops: 'asc' }],
        }),
        prisma.transitInterchange.findMany({
          orderBy: { id: 'asc' },
        }),
      ]);

      const groupedLines = { BTS: [], MRT: [] };
      for (const line of lines) {
        if (!groupedLines[line.operator]) {
          groupedLines[line.operator] = [];
        }
        groupedLines[line.operator].push({
          id: line.id,
          operator: line.operator,
          nameTh: line.nameTh,
          nameEn: line.nameEn,
          shortTh: line.shortTh,
          color: line.color,
          fareType: line.fareType,
          minutesPerStation: line.minutesPerStation ?? 2.1,
          extraEdges: line.extraEdges || [],
          breakAfter: line.breakAfter || [],
          stations: line.stations,
        });
      }

      const groupedRules = {};
      for (const rule of fareRules) {
        if (!groupedRules[rule.fareType]) {
          groupedRules[rule.fareType] = [];
        }
        groupedRules[rule.fareType].push({
          stops: rule.stops,
          fare: rule.fare,
          isCap: rule.isCap,
        });
      }

      res.json({
        source: 'database',
        operators: Object.keys(groupedLines).map((id) => ({ id, label: id })),
        lines: groupedLines,
        fareRules: groupedRules,
        interchanges: interchanges.map((ic) => ({
          fromLineId: ic.fromLineId,
          fromStationCode: ic.fromStationCode,
          toLineId: ic.toLineId,
          toStationCode: ic.toStationCode,
          transferType: ic.transferType,
          transferMinutes: ic.transferMinutes ?? (ic.transferType === 'same_system' ? 3 : 7),
          walkingNote: ic.walkingNote || '',
        })),
      });
    } catch (error) {
      console.error('Error fetching transit network:', error);
      next(error);
    }
  },
};

module.exports = { transitController, seedTransitDatabase };
