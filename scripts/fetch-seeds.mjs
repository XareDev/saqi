/**
 * Pulls real NASA POWER 25-year climatologies for the demo regions and stores
 * them in lib/climate-seeds.json. The app uses these only as an offline
 * fallback when the live API cannot be reached.
 *
 * Run: npm run seeds
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const REGIONS = [
  { name: "Biskra — Ziban", lat: 34.85, lon: 5.73 },
  { name: "El Oued — Souf", lat: 33.37, lon: 6.86 },
  { name: "Adrar — Touat", lat: 27.87, lon: -0.29 },
  { name: "Tipaza — Mitidja", lat: 36.59, lon: 2.45 },
  { name: "Sétif — high plains", lat: 36.19, lon: 5.41 },
  { name: "Oran — coastal", lat: 35.7, lon: -0.63 },
  { name: "Ghardaïa — M'zab", lat: 32.49, lon: 3.67 },
  { name: "Constantine", lat: 36.36, lon: 6.61 },
];

const PARAMS = "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,ALLSKY_SFC_SW_DWN,RH2M";
const points = {};

for (const region of REGIONS) {
  const url =
    `https://power.larc.nasa.gov/api/temporal/climatology/point` +
    `?parameters=${PARAMS}&community=AG` +
    `&longitude=${region.lon}&latitude=${region.lat}&format=JSON`;

  process.stdout.write(`Fetching ${region.name}… `);
  const res = await fetch(url, {
    headers: { "User-Agent": "Saqi-seed-script/0.1" },
  });
  if (!res.ok) {
    console.log(`failed (${res.status})`);
    continue;
  }
  const response = await res.json();
  const key = `${region.lat.toFixed(2)},${region.lon.toFixed(2)}`;
  points[key] = { ...region, response };
  console.log("ok");
  await new Promise((r) => setTimeout(r, 800));
}

const out = {
  generatedAt: new Date().toISOString(),
  source:
    "NASA POWER climatology API, community=AG, 25-year normals (2001–2025)",
  points,
};

await writeFile(
  join(__dirname, "..", "lib", "climate-seeds.json"),
  JSON.stringify(out, null, 2) + "\n",
  "utf8",
);

console.log(`\nWrote ${Object.keys(points).length} seed points.`);
