import Link from "next/link";

export default function LegalPage() {
  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <nav className="mb-8">
          <Link href="/" className="clay-btn px-3 py-1.5 text-sm">← Back to home</Link>
        </nav>

        <h1 className="text-2xl font-bold mb-6">Legal &amp; Privacy</h1>

        <section className="clay-card p-6 mb-6 border border-border">
          <h2 className="font-bold text-lg mb-3">1. Legal framework (Algeria)</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            Saqi is positioned under Algeria’s startup ecosystem law —
            <strong>Executive Decree No. 20-254</strong> (Sept 15, 2020), amended by
            <strong>Decree No. 25-311</strong> (Dec 1, 2025) — which establishes the
            national committee for awarding “startup”, “innovative project”, and
            “incubator” labels, and the “Scale-up” designation.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Under the <strong>2026 Finance Law (Law No. 25-17)</strong>, certified
            startups receive up to <strong>6 years of tax exemption</strong> (IRG/IBS/IFU),
            VAT exemptions, and a 5% customs duty rate on equipment. Portal:
            startup.dz.
          </p>
          <ul className="text-sm text-muted-foreground space-y-2 mt-3">
            <li>Startup = Algerian company, ≤8 years old, innovative model, ≤250 employees, ≥50% capital held by natural persons.</li>
            <li>Labels issued by the National Labeling Committee (startup.dz).</li>
            <li>Tax benefits require certification and compliance with decree conditions.</li>
          </ul>
        </section>

        <section className="clay-card p-6 mb-6 border border-border">
          <h2 className="font-bold text-lg mb-3">2. Privacy &amp; personal data</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            Saqi processes minimal personal data (email/password for demo auth, plot
            coordinates, crop choices, and sensor readings). This is consistent with
            <strong>Law No. 18-07</strong> on the protection of personal data (Algeria).
          </p>
          <ul className="text-sm text-muted-foreground space-y-2 mt-3">
            <li>No data is sold or shared with third parties.</li>
            <li>Demo accounts are stored in browser localStorage only (not production auth).</li>
            <li>Plot and sensor data is stored per-zone; you may delete any zone at any time.</li>
            <li>Open data used: NASA POWER (climate normals) and Open-Meteo (forecasts) — both free and open (CC BY 4.0).</li>
            <li>Plant data: OpenPlantDB and Trefle (open botanical databases).</li>
          </ul>
        </section>

        <section className="clay-card p-6 mb-6 border border-border">
          <h2 className="font-bold text-lg mb-3">3. Demo disclosure &amp; accuracy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            Saqi is a CS-club hackathon prototype. The Wokwi ESP32 field node uses an
            <strong>emulated soil probe</strong> (potentiometer), not a physical sensor.
            Replay data is labelled synthetic. No accuracy or yield guarantee is made.
            Do not rely on this for actual farming decisions without field validation.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Verdict scores combine 25 years of NASA POWER climate normals with your
            zone’s soil, water source, and growth stage — they are estimates, not
            agronomic prescriptions.
          </p>
        </section>

        <section className="clay-card p-6 border border-border">
          <h2 className="font-bold text-lg mb-3">4. Contact</h2>
          <p className="text-sm text-muted-foreground">
            CS club hackathon team · Algeria AgriTrack · For questions about data or
            this notice, contact the team via the hackathon channel.
          </p>
        </section>
      </div>
    </div>
  );
}
