import Link from "next/link";
import { ArrowRight, Play, CheckCircle } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <section className="relative leaf-gradient min-h-[60vh] flex flex-col justify-center items-center px-6 text-center overflow-hidden">
        <div className="absolute inset-0 z-0" />
        <div className="relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full clay-pressed mb-6 animate-fade-in">
            <span className="text-xs font-medium text-primary/80">CS Club Hackathon</span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
            <span className="text-xs font-medium text-muted-foreground">Algeria AgriTech</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 clay-pressed">
            Is your soil&nbsp;<br />
            <span className="text-primary">smartly&nbsp;put?</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Turn 25 years of NASA POWER climate normals into a planting verdict,
            corrected by a live root-zone probe. Multi-zone management, plant
            database research, and an AI agronomist — for greenhouse and small
            farm operators across Algeria.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <Link
              href="/plots"
              className="clay-btn primary px-8 py-4 text-lg flex items-center gap-2"
            >
              <Play className="w-5 h-5" /> Start your first zone
            </Link>
            <Link
              href="/research"
              className="clay-btn px-8 py-4 text-lg flex items-center gap-2"
            >
              <CropResearchIcon /> Research crops
            </Link>
          </div>
        </div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-6xl">
          <div className="clay-card w-full mx-auto shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary mb-1">40+ yrs</div>
                <div className="text-sm text-muted-foreground">NASA climate normals</div>
              </div>
              <div className="text-center border-l border-border/50 md:border-l md:border-t-0 md:border-y py-4 md:py-0">
                <div className="text-2xl font-bold text-primary mb-1">0 keys</div>
                <div className="text-sm text-muted-foreground">Open data, no auth</div>
              </div>
              <div className="text-center border-l border-border/50 md:border-l md:border-t-0 md:border-y py-4 md:py-0">
                <div className="text-2xl font-bold text-primary mb-1">EN · FR · AR</div>
                <div className="text-sm text-muted-foreground">Trilingual AI</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-muted/30 dark:bg-muted/10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-start gap-8">
            <div className="md:w-1/3">
              <h2 className="text-2xl font-bold mb-4">Built for Algerian soil</h2>
              <p className="text-muted-foreground mb-6">
                From the Ziban of Biskra to the palm groves of El Oued, Saqi
                scores your plot against 40-year climate history and live sensor
                data.
              </p>
              <ul className="space-y-3">
                {[
                  "Multi-zone management — tomato zone, palm zone, wheat zone",
                  "Draggable field selector with real-time area preview",
                  "Plant database research via OpenPlantDB + Trefle",
                  "AI agronomist in English, French, and Arabic",
                  "Wokwi ESP32 field node — real firmware, emulated probe",
                  "Deployed on Vercel, no API keys required",
                ].map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:w-2/3">
              <div className="clay-card p-8 border border-border">
                <h3 className="text-lg font-bold mb-6">Legal foundation</h3>
                <div className="space-y-4 text-sm">
                  <p>
                    Saqi is positioned under <strong>Executive Decree 20-254</strong>
                    (Sept 2020, amended 25-311) — Algeria's startup ecosystem
                    law. Certified startups receive up to <strong>6 years of tax
                    exemption</strong> under the 2026 Finance Law, plus VAT
                    exemptions and 5% customs duty on equipment.
                  </p>
                  <p>
                    Target buyer: greenhouse and palm-farm operators in
                    Algeria's south, sold through cooperatives and input
                    retailers at a per-hectare, per-season model.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-8">Ready to square your field?</h2>
          <Link
            href="/plots"
            className="clay-btn primary px-10 py-4 text-lg inline-block"
          >
            <ArrowRight className="w-5 h-5 mr-2" /> Create your first zone
          </Link>
        </div>
      </section>
    </div>
  );
}

function CropResearchIcon() {
  return <span className="text-xl">🔬</span>;
}
