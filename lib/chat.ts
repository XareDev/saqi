import { getCrop } from "./crops";
import type { Forecast, IrrigationDecision, Plot, Verdict } from "./types";

export type ChatLang = "en" | "fr" | "ar";

export interface Ranking {
  cropId: string;
  name: string;
  emoji: string;
  score: number;
  window: string;
}

export interface ChatContext {
  plot: Plot;
  verdict: Verdict;
  decision: IrrigationDecision | null;
  forecast: Forecast;
  rankings: Ranking[];
}

export interface ChatReply {
  reply: string;
  suggestions: string[];
  lang: ChatLang;
  engine: "local" | "llm";
}

type Intent =
  | "greeting"
  | "score"
  | "irrigate"
  | "calibrate"
  | "salinity"
  | "rain"
  | "bestcrop"
  | "business"
  | "help";

const ARABIC = /[\u0600-\u06FF]/;
const FRENCH =
  /\b(le|la|les|un|une|des|du|de|pourquoi|comment|quand|quel|quelle|irriguer|eau|sol|plante|culture|bonjour|salut|merci|sel|pluie|météo|calibrer|capteur|meilleur)\b/i;

export function detectLang(message: string): ChatLang {
  if (ARABIC.test(message)) return "ar";
  if (FRENCH.test(message)) return "fr";
  return "en";
}

function detectIntent(message: string): Intent {
  const m = message.toLowerCase();
  if (/^(hi|hello|hey|salam|salut|bonjour|مرحبا|السلام)/.test(m.trim())) {
    return "greeting";
  }
  if (
    /(best crop|which crop|what.*plant|quelle culture|quel.*planter|meilleure culture|أفضل محصول|ماذا أزرع|شنو نزرع)/.test(
      m,
    )
  ) {
    return "bestcrop";
  }
  if (/(calibr|sensor|adc|capteur|معايرة|حساس|كاليبراسيون)/.test(m)) {
    return "calibrate";
  }
  if (/(salt|salin|\bec\b|sel|ملوحة|ملح)/.test(m)) {
    return "salinity";
  }
  if (/(rain|weather|forecast|pluie|météo|مطر|طقس|توقعات)/.test(m)) {
    return "rain";
  }
  if (/(irrigat|water|when|quand|سقي|ري|متى|أسقي)/.test(m)) {
    return "irrigate";
  }
  if (/(score|verdict|why|pourquoi|لماذا|نتيجة|تقييم|درجة)/.test(m)) {
    return "score";
  }
  if (/(price|cost|business|pay|combien|سعر|تكلفة|أعمال)/.test(m)) {
    return "business";
  }
  return "help";
}

const LABEL: Record<ChatLang, Record<Verdict["label"], string>> = {
  en: {
    "Strong fit": "Strong fit",
    "Viable with management": "Viable with management",
    Marginal: "Marginal",
    "Poor fit": "Poor fit",
  },
  fr: {
    "Strong fit": "Très adapté",
    "Viable with management": "Viable avec gestion",
    Marginal: "Marginal",
    "Poor fit": "Peu adapté",
  },
  ar: {
    "Strong fit": "ملائم جداً",
    "Viable with management": "قابل للزراعة بإدارة",
    Marginal: "هامشي",
    "Poor fit": "غير ملائم",
  },
};

const WEAK_ADVICE: Record<ChatLang, Record<string, string>> = {
  en: {
    temperature: "Shift the planting window or use a tunnel / shade net.",
    water: "Balance the water budget: add irrigation or pick a shorter-cycle variety.",
    solar: "Choose a variety that tolerates lower light.",
    salinity: "Test ECe and leach salts before planting.",
  },
  fr: {
    temperature: "Décalez la fenêtre de plantation ou utilisez un tunnel / filet d'ombrage.",
    water: "Rééquilibrez le bilan hydrique : irrigation complémentaire ou variété plus courte.",
    solar: "Choisissez une variété tolérante au faible ensoleillement.",
    salinity: "Analysez l'ECe et lessivez les sels avant plantation.",
  },
  ar: {
    temperature: "غيّر نافذة الزراعة أو استخدم نفقاً / شبكة تظليل.",
    water: "وازن ميزانية الماء: أضف الري أو اختر صنفاً أقصر دورة.",
    solar: "اختر صنفاً يتحمل الإضاءة المنخفضة.",
    salinity: "اختبر ملوحة التربة (ECe) واغسل الأملاح قبل الزراعة.",
  },
};

const SUGGESTIONS: Record<ChatLang, string[]> = {
  en: ["Why this score?", "When should I irrigate?", "Is my sensor calibrated?"],
  fr: ["Pourquoi ce score ?", "Quand irriguer ?", "Le capteur est-il calibré ?"],
  ar: ["لماذا هذه الدرجة؟", "متى أسقي؟", "هل الحساس معاير؟"],
};

function pct(n: number): string {
  return `${Math.round(n)}%`;
}

function rankedList(ctx: ChatContext, lang: ChatLang, limit = 3): string {
  return ctx.rankings
    .slice(0, limit)
    .map((r, i) => {
      if (lang === "fr") return `${i + 1}) ${r.name} ${r.score}/100 (${r.window})`;
      if (lang === "ar") return `${i + 1}) ${r.name} ${r.score}/100 (${r.window})`;
      return `${i + 1}) ${r.name} ${r.score}/100 (${r.window})`;
    })
    .join(" · ");
}

export function localAnswer(message: string, ctx: ChatContext): ChatReply {
  const lang = detectLang(message);
  const intent = detectIntent(message);
  const { plot, verdict, decision, forecast } = ctx;
  const crop = getCrop(plot.cropId);
  const factor = (key: string) => verdict.factors.find((f) => f.key === key);
  const weakest = [...verdict.factors].sort(
    (a, b) => a.score / a.max - b.score / b.max,
  )[0];
  const label = LABEL[lang][verdict.label];
  const t = factor("temperature");
  const w = factor("water");
  const s = factor("solar");
  const sa = factor("salinity");
  const rain7 = forecast.days.reduce((sum, d) => sum + d.rainMm, 0);
  const advice = WEAK_ADVICE[lang][weakest.key] ?? "";

  const en = (a: string, f: string, ar: string) =>
    lang === "ar" ? ar : lang === "fr" ? f : a;

  let reply = "";

  if (intent === "greeting") {
    reply = en(
      `Salam. I'm Saqi, your agronomy assistant for ${plot.name}. I can break down this ${crop.name} verdict score by factor, tell you when to irrigate based on the live probe, explain salinity risk, walk you through probe calibration, or compare crops for this location. Ask in English, French, or Arabic — everything is grounded in your plot's actual NASA climate data and root-zone reading.`,
      `Bonjour. Je suis Saqi, votre assistant agronomie pour ${plot.name}. Je peux détailler le score de ce ${crop.nameFr} par facteur, vous dire quand irriguer selon la sonde en direct, expliquer le risque de salinité, vous guider dans l'étalonnage de la sonde, ou comparer les cultures pour cet emplacement. Posez vos questions en anglais, français ou arabe — tout repose sur les données climatiques NASA réelles de votre parcelle et la lecture de la zone racinaire.`,
      `مرحبا. أنا ساقي، مساعدك الزراعي لقطعة ${plot.name}. يمكنني شرح درجة محصول ${crop.nameAr} حسب العامل، وموعد الري حسب قراءة الحساس المباشر، والمخاطر المرتبطة بالملوحة، وعملية معايرة الحساس، أو مقارنة المحاصيل لهذا الموقع. اسأل بالإنجليزية أو الفرنسية أو العربية — كل شيء مبني على بيانات المناخ الفعلية من ناسا وقراءة منطقة الجذور لقطعتك.`
    );
  } else if (intent === "score") {
    reply = en(
      `${crop.name} at ${plot.name} scores ${verdict.score}/100 — ${label}. Here is the breakdown: Temperature ${Math.round(t?.score ?? 0)}/30, water ${Math.round(w?.score ?? 0)}/30, solar ${Math.round(s?.score ?? 0)}/15, salinity ${Math.round(sa?.score ?? 0)}/25. The weakest link is ${weakest.label.toLowerCase()}. ${advice} The best planting window is ${verdict.window.label}, and the seasonal rainfall covers about ${Math.round(verdict.climate.seasonRainMm / ((crop.waterNeedMm[0] + crop.waterNeedMm[1]) / 2) * 100)}% of this crop's water demand. Recorded extremes in this window: ${Math.round(verdict.climate.extremeMin)} to ${Math.round(verdict.climate.extremeMax)} °C.`,
      `${crop.nameFr} à ${plot.name} obtient ${verdict.score}/100 — ${label}. Détail : Température ${Math.round(t?.score ?? 0)}/30, eau ${Math.round(w?.score ?? 0)}/30, solaire ${Math.round(s?.score ?? 0)}/15, salinité ${Math.round(sa?.score ?? 0)}/25. Le point faible est ${weakest.label.toLowerCase()}. ${advice} La meilleure fenêtre de plantation est ${verdict.window.label}, et les précipitations saisonnières couvrent environ ${Math.round(verdict.climate.seasonRainMm / ((crop.waterNeedMm[0] + crop.waterNeedMm[1]) / 2) * 100)}% des besoins en eau de cette culture. Extrêmes enregistrés dans cette fenêtre : ${Math.round(verdict.climate.extremeMin)} à ${Math.round(verdict.climate.extremeMax)} °C.`,
      `درجة محصول ${crop.nameAr} في ${plot.name} هي ${verdict.score}/100 — ${label}. التفاصيل: الحرارة ${Math.round(t?.score ?? 0)}/30، الماء ${Math.round(w?.score ?? 0)}/30، الشمس ${Math.round(s?.score ?? 0)}/15، الملوحة ${Math.round(sa?.score ?? 0)}/25. أضعف عامل هو ${weakest.label}. ${advice} أفضل نافذة زراعة هي ${verdict.window.label}, وتغطي الأمطار الموسمية حوالي ${Math.round(verdict.climate.seasonRainMm / ((crop.waterNeedMm[0] + crop.waterNeedMm[1]) / 2) * 100)}% من احتياجات المحصول من الماء. أقسى الظروف المسجلة في هذه النافذة: ${Math.round(verdict.climate.extremeMin)} إلى ${Math.round(verdict.climate.extremeMax)} °C.`
    );
  } else if (intent === "irrigate") {
    if (!decision) {
      reply = en(
        "No probe reading has been recorded yet for this plot. To get an irrigation decision, either send a simulated reading from the dashboard (drag the probe slider and click Send reading), run the 48-hour replay to generate a synthetic drying curve, or connect a real Wokwi ESP32 field node that posts to /api/readings. Once a reading exists, I can tell you exactly when and how long to irrigate.",
        "Aucune lecture de sonde n'a été enregistrée pour cette parcelle pour l'instant. Pour obtenir une décision d'irrigation, envoyez une lecture simulée depuis le tableau de bord (déplacez le curseur de la sonde et cliquez sur Envoyer une lecture), lancez le replay de 48 heures pour générer une courbe de dessèchement synthétique, ou connectez un vrai nœud de terrain ESP32 Wokwi qui publie sur /api/readings. Dès qu'une lecture existe, je peux vous dire exactement quand et combien de temps irriguer.",
        "لم يتم تسجيل أي قراءة من الحساس بعد لهذه القطعة. للحصول على قرار الري، أرسل قراءة محاكاة من لوحة التحكم (اسحب شريط الحساس وانقر على إرسال قراءة)، أو شغّل إعادة 48 ساعة لتوليد curva جفاف صناعي، أو 연결 عقدة حقْل ESP32 حقيقية من Wokwi تنشر على /api/readings. بمجرد وجود قراءة، يمكنني تحديد وقت ومدة الري بدقة."
      );
    } else {
      const actionWord = en(
        decision.action === "irrigate" ? "Irrigate now" : decision.action === "delay" ? "Delay irrigation" : "Hold irrigation",
        decision.action === "irrigate" ? "Irriguez maintenant" : decision.action === "delay" ? "Reportez l'irrigation" : "Ne pas irriguer",
        decision.action === "irrigate" ? "اسقِ الآن" : decision.action === "delay" ? "أجّل الري" : "لا تسقِ الآن"
      );
      reply = en(
        `${actionWord}: ${decision.reason} The root zone is at ${decision.moisturePct}% available water versus the ${decision.triggerPct}% trigger for ${crop.name} at the ${plot.stage} stage. Rain forecast over the next 48 hours: ${decision.rainNext48h} mm. Reference evapotranspiration (ET₀) today: ${decision.et0} mm. Estimated water deficit: ${decision.deficitMm} mm, which at an 8 mm/h drip rate equals about ${decision.durationMin} minutes of irrigation. Recheck in roughly ${decision.nextCheckHours} hours.`,
        `${actionWord} : ${decision.reason} La zone racinaire est à ${decision.moisturePct}% d'eau disponible contre un déclencheur de ${decision.triggerPct}% pour ${crop.nameFr} au stade ${plot.stage}. Précipitations prévues sur les 48 prochaines heures : ${decision.rainNext48h} mm. Évapotranspiration de référence (ET₀) aujourd'hui : ${decision.et0} mm. Déficit hydrique estimé : ${decision.deficitMm} mm, soit environ ${decision.durationMin} minutes d'irrigation à un débit goutte-à-goutte de 8 mm/h. Reverifiez dans environ ${decision.nextCheckHours} heures.`,
        `${actionWord}: ${decision.reason} منطقة الجذر عند ${decision.moisturePct}% من الماء المتاح مقابل مشغل ${decision.triggerPct}% لـ ${crop.nameAr} في مرحلة ${plot.stage}. توقعات المطر خلال 48 ساعة: ${decision?.rainNext48h ?? forecast.rainNext48h} مم. النتح المرجعي (ET₀) اليوم: ${decision.et0} مم. العجز المائي المقدر: ${decision.deficitMm} مم، وهو ما يعادل حوالي ${decision.durationMin} دقيقة ري بمعدل 8 مم/ساعة. أعد الفحص خلال حوالي ${decision.nextCheckHours} ساعة.`
      );
    }
  } else if (intent === "calibrate") {
    reply = en(
      `Two-point calibration is enough to turn a raw probe reading into a meaningful moisture percentage. Step 1: place the probe in dry air and record the raw ADC value as "dry" (currently ${plot.calibration.dry}). Step 2: place the probe in saturated soil or water and record that reading as "wet" (currently ${plot.calibration.wet}). Saqi then maps every reading with: moisture = (dry − raw) / (dry − wet). The dry value must be at least 50 counts above wet. In the dashboard, open Calibrate, enter both values, and the preview will show you the resulting moisture % for the latest raw reading. For Saharan soils, recalibrate if you change soil type or add amendments — salinity and texture shift the curve.`,
      `L'étalonnage à deux points suffit à transformer une lecture brute de sonde en pourcentage d'humidité significatif. Étape 1 : placez la sonde à l'air sec et relevez la valeur ADC brute comme "sec" (actuellement ${plot.calibration.dry}). Étape 2 : placez la sonde dans un sol saturé ou dans l'eau et relevez cette lecture comme "humide" (actuellement ${plot.calibration.wet}). Saqi mappe ensuite chaque lecture avec : humidité = (sec − brut) / (sec − humide). La valeur sec doit être supérieure d'au moins 50 counts à la valeur humide. Dans le tableau de bord, ouvrez l'étalonnage, saisissez les deux valeurs, et l'aperçu affichera le pourcentage d'humidité résultant pour la dernière lecture brute. Pour les sols sahariens, réétalonnez si vous changez de type de sol ou ajoutez des amendements — la salinité et la texture déplacent la courbe.`,
      `معايرة نقطتان كافيتان لتحويل قراءة الحساس الخام إلى نسبة رطوبة ذات معنى. الخطوة 1: ضع الحساس في الهواء الجاف وسجل قيمة ADC كـ "جاف" (حالياً ${plot.calibration.dry}). الخطوة 2: ضع الحساس في تربة مشبعة أو ماء وسجل القراءة كـ "رطب" (حالياً ${plot.calibration.wet}). ثم يقوم ساقي بتحويل كل قراءة باستخدام: الرطوبة = (جاف − خام) / (جاف − رطب). يجب أن تكون القيمة الجافة أعلى بمقدار 50 عدّة على الأقل من القيمة الرطبة. في لوحة التحكم، افتح المعايرة وأدخل القيمتين وسيظهر المعاينة النسبة المئوية للرطوبة للآخر قراءة خام. بالنسبة للتربة الصحراوية، أعد المعايرة إذا غيرت نوع التربة أو أضفت تعديلات — الملوحة والملمس ينحنيان المنحنى.`
      );
  } else if (intent === "salinity") {
    const annual = Math.round(verdict.climate.annualRainMm);
    reply = en(
      `${crop.name} tolerates about ${crop.salinityECe} dS/m of soil salinity (ECe) before yield declines. Annual rainfall here is ${annual} mm, which gives this plot an aridity index of roughly ${Math.round((1 - annual / 350) * 100)}%. ${plot.ec != null ? `Your measured ECe is ${plot.ec} dS/m.` : "No ECe has been measured yet — add a soil test to sharpen this assessment."} If the measured value exceeds the crop's threshold, leach salts with extra irrigation (apply more water than the crop needs to push salts below the root zone) and consider adding gypsum or organic matter to improve soil structure. Calcareous and sandy Saharan soils are especially prone to salt buildup, so this factor matters most in the south.`,
      `${crop.nameFr} tolère environ ${crop.salinityECe} dS/m de salinité du sol (ECe) avant que le rendement ne baisse. Les précipitations annuelles ici sont de ${annual} mm, ce qui donne à cette parcelle un indice d'aridité d'environ ${Math.round((1 - annual / 350) * 100)}%. ${plot.ec != null ? `Votre ECe mesuré est de ${plot.ec} dS/m.` : "Aucun ECe n'a été mesuré pour l'instant — ajoutez un test de sol pour affiner cette évaluation."} Si la valeur mesurée dépasse le seuil de la culture, lessivez les sels par irrigation supplémentaire (appliquez plus d'eau que nécessaire pour pousser les sels sous la zone racinaire) et envisagez d'ajouter du gypse ou de la matière organique pour améliorer la structure du sol. Les sols sahariens calcaires et sableux sont particulièrement sujets à l'accumulation de sel, donc ce facteur est crucial dans le sud.`,
      `يتحمل محصول ${crop.nameAr} حوالي ${crop.salinityECe} dS/m من ملوحة التربة (ECe) قبل أن ينخفض الغلة. الأمطار السنوية هنا ${annual} مم، مما يعطي مؤشر جفاف حوالي ${Math.round((1 - annual / 350) * 100)}%. ${plot.ec != null ? `القياس الحالي لملوحة التربة هو ${plot.ec} dS/m.` : "لم يتم قياس ECe بعد — أضف اختبار تربة لتوضيح هذا التقييم."} إذا تجاوزت القيمة المقلية العتبة، اغسل الأملاح بري إضافي (أضف مزيدًا من الماء لدفع الأملاح تحت منطقة الجذر) وفكر في إضافة الجبس أو المادة العضوية لتحسين بنية التربة. تربة الصحراء الكلسية والرملية عرضة بشكل خاص لتراكم الملح، لذا هذا العامل مهم جداً في الجنوب.`
      );
  } else if (intent === "rain") {
    reply = en(
      `Rain forecast over the next 48 hours: ${decision?.rainNext48h ?? forecast.rainNext48h} mm. Over the next 7 days: ${Math.round(rain7)} mm. Reference evapotranspiration (ET₀) today: ${forecast.et0Today} mm. ${forecast.rainNext48h >= 6 ? "That is enough rain to justify delaying irrigation — hold and recheck after the rain event." : "That is not enough rain to skip irrigation — proceed with your planned watering schedule."} For ${crop.name}, soil moisture drops roughly in proportion to ET₀, so track both the forecast and your probe readings together.`,
      `Précipitations prévues sur les 48 prochaines heures : ${decision?.rainNext48h ?? forecast.rainNext48h} mm. Sur les 7 prochains jours : ${Math.round(rain7)} mm. Évapotranspiration de référence (ET₀) aujourd'hui : ${forecast.et0Today} mm. ${forecast.rainNext48h >= 6 ? "C'est assez de pluie pour justifier un report de l'irrigation — attendez et revérifiez après l'épisode pluvieux." : "Ce n'est pas assez de pluie pour sauter l'irrigation — maintenez votre programme d'arrosage prévu."} Pour ${crop.nameFr}, l'humidité du sol diminue environ proportionnellement à l'ET₀, donc suivez à la fois les prévisions et les lectures de votre sonde.`,
      `توقعات المطر خلال 48 ساعة: ${decision?.rainNext48h ?? forecast.rainNext48h} مم. خلال 7 أيام: ${Math.round(rain7)} مم. النتح المرجعي (ET₀) اليوم: ${forecast.et0Today} مم. ${forecast.rainNext48h >= 6 ? "هذا مطر كافٍ لتأجيل الري — انتظر وأعد الفحص بعد حدث المطر." : "ليس هذا مطراً كافياً لتخطي الري — تابع جدول الري المخطط له."} بالنسبة لـ ${crop.nameAr}, تنخفض رطوبة التربة تقريبياً بنسبة النتح المرجعي، لذا راقب كل من التوقعات وقراءات الحساس معًا.`
      );
  } else if (intent === "bestcrop") {
    const top3 = ctx.rankings.slice(0, 3);
    const currentRank = ctx.rankings.findIndex((r) => r.cropId === crop.id) + 1;
    reply = en(
      `For this plot at ${plot.name}, here are the best crop fits based on 25 years of NASA climate normals: ` + top3.map((r, i) => (i + 1) + ") " + r.name + " — " + r.score + "/100 (" + r.window + ")").join("; ") + ". " + crop.name + " is currently ranked #" + currentRank + " at " + verdict.score + "/100. This ranking weighs temperature fit, water balance, solar resource, and salinity tolerance against this location's specific climate. If you are flexible on crop choice, the top-ranked option generally needs the least supplemental irrigation and carries the lowest climate risk for this plot.",
      `Pour cette parcelle à ${plot.name}, voici les meilleures cultures selon les normales climatiques NASA sur 25 ans : ` + top3.map((r, i) => (i + 1) + ") " + r.name + " — " + r.score + "/100 (" + r.window + ")").join("; ") + ". " + crop.nameFr + " est actuellement classé n°" + currentRank + " avec " + verdict.score + "/100. Ce classement pèse l'adéquation thermique, le bilan hydrique, la ressource solaire et la tolérance à la salinité contre le climat spécifique de cet emplacement. Si vous êtes flexible sur le choix de la culture, l'option classée première nécessite généralement le moins d'irrigation supplémentaire et présente le moindre risque climatique pour cette parcelle.",
      `أفضل المحاصيل لهذه القطعة في ${plot.name} بناءً على بيانات ناسا لمدة 25 سنة: ` + top3.map((r, i) => (i + 1) + ") " + r.name + " — " + r.score + "/100 (" + r.window + ")").join("; ") + ". محصول " + crop.nameAr + " مصنف حالياً في المرتبة #" + currentRank + " بدرجة " + verdict.score + "/100. هذا التصنيف يزن توافق درجة الحرارة والتوازن المائي والموارد الشمسية وتحمل الملوحة ضد مناخ هذا الموقع المحدد. إذا كنت مرناً في اختيار المحصول، فإن الخيار الأعلى تصنيفاً يحتاج عموماً إلى أقل ري إضافي ويحمل أقل خطر مناخي لهذه القطعة."
    );
  } else if (intent === "business") {
    reply = en(
      `Saqi is positioned as a per-hectare, per-season service for greenhouse and palm-farm operators, sold through cooperatives and input retailers rather than direct subscriptions. The value story is water and pump energy saved — benchmarked against pilots like Nokia's Djezzy project that cut water use by 40% per irrigation line with payback under two years. For a CS-club hackathon, the relevant angle is architecture: satellite climate normals corrected by a live root-zone probe, exposed through an API that a Wokwi ESP32 can call, with a web dashboard for the human-in-the-loop decision. Algeria's startup law 20-254 offers tax incentives for certified startups, which strengthens the investor case.`,
      `Saqi est positionné comme un service à l'hectare et à la saison pour les opérateurs de serres et de palmeraies, vendu via des coopératives et des revendeurs d'intrants plutôt que par abonnement direct. L'argument de valeur est l'eau et l'énergie de pompage économisées, comparé à des projets pilotes comme celui de Djezzy de Nokia qui a réduit la consommation d'eau de 40 % par ligne d'irrigation avec un retour sur investissement inférieur à deux ans. Pour un hackathon de club d'informatique, l'angle pertinent est l'architecture : normales climatiques satellitaires corrigées par une sonde de zone racinaire en direct, exposées via une API qu'un ESP32 Wokwi peut appeler, avec un tableau de bord web pour la décision humaine dans la boucle. La loi algérienne sur les startups 20-254 offre des incitations fiscales aux startups certifiées, ce qui renforce l'argument pour les investisseurs.`,
      `يتم positioning Saqi كخدمة لكل هكتار لكل موسم لمزارعي البيوت المحمية والنخيل، تُباع عبر التعاونيات وبائعي المدخلات بدلاً من الاشتراكات المباشرة. قصة القيمة هي توفير الماء وطاقة الضخ — مقارنة بمشاريع نموذجية مثل مشروع دجززي من نوكيا الذي خفض استهلاك المياه بنسبة 40% لكل خط ري مع استرداد التكلفة خلال أقل من عامين. بالنسبة لهاكاثون نادي علوم الكمبيوتر، الزاوية ذات الصلة هي الهندسة المعمارية: normales المناخية الأقمار الصناعية المصححة بقراءة منطقة الجذر المباشر، مكشوفة عبر واجهة برمجة تطبيقات يمكن لـ ESP32 من Wokwi استدعاؤها، مع لوحة تحكم ويب لاتخاذ القرار البشري داخل الحلقة. قانون الشركات الناشئة الجزائري 20-254 يقدم حوافز ضريبية للشركات الناشئة المعتمدة، مما يقوي حجة المستثمرين.`
      );
  } else {
    reply = en(
      `${crop.name} at ${plot.name}: ${verdict.score}/100 (${label}). ${decision ? decision.reason : "No live probe reading yet — send one from the dashboard or run the replay to generate telemetry."} This score blends 25 years of NASA POWER climate normals (temperature, rain, radiation, humidity) with your plot's specific soil, water source, and growth stage. Ask me about the score breakdown, irrigation timing, salinity risk, probe calibration, or the best alternative crops for this location.`,
      `${crop.nameFr} à ${plot.name} : ${verdict.score}/100 (${label}). ${decision ? decision.reason : "Aucune lecture de sonde en direct pour l'instant — envoyez-en une depuis le tableau de bord ou lancez le replay pour générer la télémétrie."} Ce score combine 25 ans de normales climatiques NASA POWER (température, pluie, rayonnement, humidité) avec le sol spécifique, la source d'eau et le stade de croissance de votre parcelle. Demandez-moi le détail du score, le timing de l'irrigation, le risque de salinité, l'étalonnage de la sonde, ou les meilleures cultures alternatives pour cet emplacement.`,
      `محصول ${crop.nameAr} في ${plot.name}: ${verdict.score}/100 (${label}). ${decision ? decision.reason : "لا توجد قراءة حساس مباشرة بعد — أرسل واحدة من لوحة التحكم أو شغّل الإعادة لتوليد البيانات القياسية."} هذه الدرجة تدمج 25 سنة من normales المناخية من ناسا POWER (درجة الحرارة، المطر، الإشعاع، الرطوبة) مع تربة قطعتك ومصدر المياه ومرحلة النمو. اسألني عن تفصيل الدرجة أو توقيت الري أو خطر الملوحة أو معايرة الحساس أو أفضل المحاصيل البديلة لهذا الموقع.`
      );
  }

  return { reply, suggestions: SUGGESTIONS[lang], lang, engine: "local" };
}

export function buildSystemPrompt(ctx: ChatContext): string {
  const compact = {
    plot: {
      name: ctx.plot.name,
      lat: ctx.plot.lat,
      lon: ctx.plot.lon,
      crop: getCrop(ctx.plot.cropId).name,
      waterSource: ctx.plot.waterSource,
      soil: ctx.plot.soil,
      stage: ctx.plot.stage,
      calibration: ctx.plot.calibration,
      ec: ctx.plot.ec,
    },
    verdict: {
      score: ctx.verdict.score,
      label: ctx.verdict.label,
      window: ctx.verdict.window.label,
      factors: ctx.verdict.factors,
      actions: ctx.verdict.actions,
      climate: {
        annualRainMm: Math.round(ctx.verdict.climate.annualRainMm),
        seasonRainMm: ctx.verdict.climate.seasonRainMm,
        seasonMeanT: ctx.verdict.climate.seasonMeanT,
        extremeMax: ctx.verdict.climate.extremeMax,
      },
    },
    irrigation: ctx.decision,
    forecast: {
      rainNext48h: ctx.forecast.rainNext48h,
      et0Today: ctx.forecast.et0Today,
      days: ctx.forecast.days,
    },
    rankings: ctx.rankings,
  };

  return [
    "You are Saqi, a pragmatic agronomy assistant for Algerian farmers and cooperative advisors.",
    "Answer in the language of the user (Arabic, French, or English). Be thorough and detailed — give numbers, reasoning, and actionable next steps. Aim for 120-200 words unless the user asks for brevity.",
    "Use only the numbers in the context. Never invent sensor readings, prices, or yield guarantees.",
    "If a value is missing, say so and suggest the calibration or soil test that would fill it.",
    "Be concrete: mention irrigation minutes, mm of rain, ECe thresholds, or the weakest scoring factor.",
    "",
    "CONTEXT JSON:",
    JSON.stringify(compact),
  ].join("\n");
}
