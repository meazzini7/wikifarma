// Calcoli dei calcolatori /strumenti (puri, testati in tests/). Formule e soglie
// pubblicate: la fonte di ognuna e' indicata nella pagina dello strumento.
const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
const DAY = 86400000;

// OMS, adulti
export function bmi({ weight, height }) {
  if (!inRange(weight, 25, 350) || !inRange(height, 120, 230)) return null;
  const m = height / 100;
  const value = weight / (m * m);
  const bands = [
    [16, 'Grave magrezza', 'bad'], [18.5, 'Sottopeso', 'warn'], [25, 'Normopeso', 'ok'], [30, 'Sovrappeso', 'warn'],
    [35, 'Obesità di classe I', 'bad'], [40, 'Obesità di classe II', 'bad'], [Infinity, 'Obesità di classe III', 'bad'],
  ];
  const [, label, tone] = bands.find(([max]) => value < max);
  return { value: round(value, 1), label, tone, min: round(18.5 * m * m, 1), max: round(24.9 * m * m, 1) };
}

export const ACTIVITY = [
  { id: 'sedentario', label: 'Sedentaria (ufficio, poco movimento)', factor: 1.2 },
  { id: 'leggero', label: 'Leggera (1-3 allenamenti a settimana)', factor: 1.375 },
  { id: 'moderato', label: 'Moderata (3-5 allenamenti a settimana)', factor: 1.55 },
  { id: 'intenso', label: 'Intensa (6-7 allenamenti a settimana)', factor: 1.725 },
];

// Mifflin-St Jeor (1990)
export function calories({ sex, age, weight, height, activity }) {
  if (!inRange(age, 18, 100) || !inRange(weight, 30, 300) || !inRange(height, 120, 230)) return null;
  const level = ACTIVITY.find((a) => a.id === activity) || ACTIVITY[0];
  const basal = 10 * weight + 6.25 * height - 5 * age + (sex === 'm' ? 5 : -161);
  return { basal: Math.round(basal), total: Math.round((basal * level.factor) / 10) * 10 };
}

// Classificazione ESH: decide il valore peggiore fra massima e minima
export function bloodPressure({ systolic, diastolic }) {
  if (!inRange(systolic, 60, 260) || !inRange(diastolic, 30, 160) || diastolic >= systolic) return null;
  if (systolic >= 180 || diastolic >= 110) return { label: 'Ipertensione di grado 3', tone: 'bad', urgent: true, text: 'Valori molto alti. Ripeti la misura dopo qualche minuto di riposo. Se restano così contatta subito un medico; con dolore al petto, affanno, forte mal di testa, disturbi della vista, della parola o della forza chiama il 112.' };
  if (systolic >= 160 || diastolic >= 100) return { label: 'Ipertensione di grado 2', tone: 'bad', text: 'Valori alti: parlane con il medico nei prossimi giorni, portando le misure fatte a casa.' };
  if (systolic >= 140 || diastolic >= 90) return { label: 'Ipertensione di grado 1', tone: 'warn', text: 'Sopra la soglia. Una sola misura non basta per una diagnosi: ripetila per alcuni giorni e parlane con il medico.' };
  if (systolic >= 130 || diastolic >= 85) return { label: 'Normale-alta', tone: 'warn', text: 'Ancora nella norma ma da tenere d’occhio: meno sale, movimento regolare, peso e controlli periodici.' };
  if (systolic < 90 || diastolic < 60) return { label: 'Pressione bassa', tone: 'warn', text: 'Spesso non è un problema. Se hai capogiri, svenimenti o stanchezza marcata, sentine il medico.' };
  if (systolic >= 120 || diastolic >= 80) return { label: 'Normale', tone: 'ok', text: 'Valori nella norma.' };
  return { label: 'Ottimale', tone: 'ok', text: 'Valori ideali: continua così.' };
}

const parseDay = (s) => {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(t) ? null : t;
};
const todayUtc = (now) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

// Regola di Naegele: 280 giorni dall'ultima mestruazione, corretta per il ciclo
export function dueDate({ lastPeriod, cycle = 28 }, now = new Date()) {
  const lmp = parseDay(lastPeriod);
  if (lmp === null || !inRange(cycle, 21, 40)) return null;
  const today = todayUtc(now);
  const start = lmp + (cycle - 28) * DAY;
  const elapsed = Math.floor((today - start) / DAY);
  if (lmp > today || elapsed > 300) return null;
  const days = Math.max(0, elapsed);
  const week = Math.floor(days / 7);
  return { date: start + 280 * DAY, week, day: days % 7, trimester: week < 13 ? 1 : week < 28 ? 2 : 3, left: Math.max(0, 280 - days) };
}

// Ovulazione stimata 14 giorni prima del ciclo successivo; finestra fertile: i 5 giorni prima e il giorno stesso
export function fertileWindow({ lastPeriod, cycle = 28 }) {
  const lmp = parseDay(lastPeriod);
  if (lmp === null || !inRange(cycle, 21, 40)) return null;
  const ovulation = lmp + (cycle - 14) * DAY;
  return { from: ovulation - 5 * DAY, ovulation, to: ovulation, next: lmp + cycle * DAY };
}

// Cicli di circa 90 minuti e 15 minuti per addormentarsi (medie)
export function bedtimes({ wake }) {
  const m = String(wake || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const minutes = +m[1] * 60 + +m[2];
  return [6, 5, 4].map((cycles) => {
    const t = (minutes - cycles * 90 - 15 + 2880) % 1440;
    return { cycles, hours: (cycles * 90) / 60, time: `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` };
  });
}

// EFSA 2010: assunzione adeguata di acqua TOTALE (cibi compresi); circa l'80% dalle bevande
export function water({ who }) {
  const total = { uomo: 2.5, donna: 2.0, gravidanza: 2.3, allattamento: 2.7 }[who];
  if (!total) return null;
  const drinks = round(total * 0.8, 1);
  return { total, drinks, glasses: Math.round((drinks * 1000) / 200) };
}

// Rapporto vita/altezza (NICE)
export function waistRatio({ waist, height }) {
  if (!inRange(waist, 40, 220) || !inRange(height, 120, 230)) return null;
  const value = round(waist / height, 2);
  if (value < 0.4) return { value, label: 'Sotto l’intervallo di riferimento', tone: 'warn', limit: Math.floor(height / 2) };
  if (value < 0.5) return { value, label: 'Nella norma', tone: 'ok', limit: Math.floor(height / 2) };
  if (value < 0.6) return { value, label: 'Rischio aumentato', tone: 'warn', limit: Math.floor(height / 2) };
  return { value, label: 'Rischio alto', tone: 'bad', limit: Math.floor(height / 2) };
}
