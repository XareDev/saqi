import type { Db } from "mongodb";
import { makePlot } from "./defaults";
import type { Plot, Reading } from "./types";

interface MemoryStore {
  plots: Map<string, Plot>;
  readings: Map<string, Reading[]>;
}

const globalStore = globalThis as unknown as { __saqiStore?: MemoryStore };
const mem: MemoryStore =
  globalStore.__saqiStore ??
  (globalStore.__saqiStore = { plots: new Map(), readings: new Map() });

const MAX_READINGS = 900;

function useMongo(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

const mongoGlobal = globalThis as unknown as {
  __saqiMongo?: { client: unknown; db: Db };
};

async function mongoDb(): Promise<Db> {
  if (mongoGlobal.__saqiMongo) return mongoGlobal.__saqiMongo.db;
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(process.env.MONGODB_URI as string, {
    serverSelectionTimeoutMS: 6000,
  });
  await client.connect();
  const db = client.db("saqi");
  mongoGlobal.__saqiMongo = { client, db };
  return db;
}

function logStoreError(where: string, error: unknown) {
  console.error(`[saqi/store] ${where} fell back to memory:`, error);
}

export async function upsertPlot(plot: Plot): Promise<Plot> {
  if (useMongo()) {
    try {
      const db = await mongoDb();
      await db.collection("plots").updateOne({ id: plot.id }, { $set: plot }, { upsert: true });
      return plot;
    } catch (error) {
      logStoreError("upsertPlot", error);
    }
  }
  mem.plots.set(plot.id, plot);
  return plot;
}

export async function getPlot(id: string): Promise<Plot | null> {
  if (useMongo()) {
    try {
      const db = await mongoDb();
      const doc = await db.collection<Plot>("plots").findOne({ id });
      if (doc) {
        const { _id, ...plot } = doc as Plot & { _id?: unknown };
        return plot;
      }
    } catch (error) {
      logStoreError("getPlot", error);
    }
  }
  return mem.plots.get(id) ?? null;
}

export async function listPlots(): Promise<Plot[]> {
  if (useMongo()) {
    try {
      const db = await mongoDb();
      const docs = await db
        .collection<Plot>("plots")
        .find({})
        .sort({ updatedAt: -1 })
        .limit(50)
        .toArray();
      return docs.map(({ _id, ...plot }) => plot as Plot);
    } catch (error) {
      logStoreError("listPlots", error);
    }
  }
  return [...mem.plots.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function addReading(reading: Reading): Promise<void> {
  if (useMongo()) {
    try {
      const db = await mongoDb();
      await db.collection<Reading>("readings").insertOne(reading);
      return;
    } catch (error) {
      logStoreError("addReading", error);
    }
  }
  const list = mem.readings.get(reading.plotId) ?? [];
  list.push(reading);
  if (list.length > MAX_READINGS) list.splice(0, list.length - MAX_READINGS);
  mem.readings.set(reading.plotId, list);
}

export async function listReadings(
  plotId: string,
  sinceMs = 0,
  limit = 400,
): Promise<Reading[]> {
  if (useMongo()) {
    try {
      const db = await mongoDb();
      const docs = await db
        .collection<Reading>("readings")
        .find({ plotId, ts: { $gte: sinceMs } })
        .sort({ ts: -1 })
        .limit(limit)
        .toArray();
      return docs
        .map(({ _id, ...reading }) => reading as Reading)
        .reverse();
    } catch (error) {
      logStoreError("listReadings", error);
    }
  }
  return (mem.readings.get(plotId) ?? [])
    .filter((r) => r.ts >= sinceMs)
    .slice(-limit);
}

export async function getOrCreatePlot(
  id: string,
  overrides: Partial<Plot> = {},
): Promise<Plot> {
  const existing = await getPlot(id);
  if (existing) return existing;
  const plot = makePlot({ ...overrides, id });
  await upsertPlot(plot);
  return plot;
}
