"use client";

import { useState } from "react";
import { Play, Wifi, Code, Smartphone, AlertCircle } from "lucide-react";
import { useTheme } from "@/components/providers";

export default function WokwiPage() {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Field Node</h1>
            <p className="text-muted-foreground">
              Connect a real ESP32 (or Wokwi simulation) to your Saqi zones.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="clay-btn primary px-6 py-3 flex items-center gap-2">
              <Wifi className="w-4 h-4" /> Connect node
            </button>
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-5">
          {[
            {
              num: "01",
              title: "Open Wokwi",
              desc: "Go to wokwi.com, create a free account, and start a new ESP32 project.",
              icon: <Wifi className="w-5 h-5 text-primary" />,
            },
            {
              num: "02",
              title: "Paste the firmware",
              desc: "Copy sketch.ino into sketch.ino and set APP_URL to your deployed Saqi URL.",
              icon: <Code className="w-5 h-5 text-primary" />,
            },
            {
              num: "03",
              title: "Wire the diagram",
              desc: "Potentiometer SIG → GPIO 34 (emulated probe). GPIO 2 → 220Ω → LED (relay).",
              icon: <Smartphone className="w-5 h-5 text-primary" />,
            },
            {
              num: "04",
              title: "Run and verify",
              desc: "Drag the potentiometer slider. The dashboard updates and the LED reacts.",
              icon: <Play className="w-5 h-5 text-primary" />,
            },
          ].map((step) => (
            <Step key={step.num} num={step.num} title={step.title} desc={step.desc} icon={step.icon} />
          ))}
        </div>

        {/* Firmware block */}
        <div className="mt-10 clay-card p-6 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Code className="w-5 h-5 text-primary" />
            <h3 className="font-bold">sketch.ino</h3>
          </div>
          <div className="clay-input p-4 font-mono text-sm overflow-x-auto border border-border mb-4">{`#define APP_URL "https://saqi-blond.vercel.app"
#define PLOT_ID "plot-biskra-tomato"

// ... (full firmware in wokwi/sketch.ino)`}</div>
          <button
            onClick={() => {
              navigator.clipboard.writeText("https://saqi-blond.vercel.app");
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="clay-btn px-6 py-3 w-full"
          >
            {copied ? (
              <>
                <span className="text-green-600 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium">Copy APP_URL</span>
              </>
            )}
          </button>
        </div>

        {/* Disclosure */}
        <div className="mt-8 clay-card p-5 border border-warning/30 bg-warning/10 dark:bg-warning/5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning mt-0.5 shrink-0" />
            <div>
              <h4 className="font-bold text-warning">Demo disclosure</h4>
              <p className="text-sm text-muted-foreground mt-1">
                The firmware is real and flashes to a physical ESP32. The soil probe is emulated in
                Wokwi via a potentiometer. Replay data is labelled synthetic. Do not claim field
                accuracy for the emulated signal in your pitch.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({ num, title, desc, icon }: { num: string; title: string; desc: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 clay-card p-4 border border-border">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shadow-sm">
        {num}
      </div>
      <div>
        <div className="flex items-center gap-2 mb-1">
          {icon}
          <span className="font-bold">{title}</span>
        </div>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
