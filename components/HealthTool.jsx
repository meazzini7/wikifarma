'use client';

import { useState } from 'react';
import * as calc from '@/lib/healthTools';
import { trackEvent } from '@/lib/gtag';

const num = (v) => {
  const n = Number(String(v ?? '').trim().replace(',', '.'));
  return String(v ?? '').trim() === '' ? NaN : n;
};
const fmt = (n, d = 1) => n.toLocaleString('it-IT', { maximumFractionDigits: d });
const day = (t) => new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDay = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const height = { name: 'height', label: 'Altezza', unit: 'cm', placeholder: '170' };
const weight = { name: 'weight', label: 'Peso', unit: 'kg', placeholder: '70' };
const lastPeriod = { name: 'lastPeriod', label: 'Primo giorno dell’ultima mestruazione', type: 'date' };
const cycle = { name: 'cycle', label: 'Durata del ciclo', unit: 'giorni', placeholder: '28', initial: '28' };

// Campi, calcolo e risultato di ogni strumento. `run` ritorna null se i dati non
// sono plausibili; `show` ritorna { tone, value, label, rows, text, urgent }.
const TOOLS = {
  'calcolo-imc': {
    fields: [weight, height],
    error: 'Controlla i valori: peso in chili (25-350) e altezza in centimetri (120-230). Il calcolo vale per gli adulti.',
    run: (v) => calc.bmi({ weight: num(v.weight), height: num(v.height) }),
    show: (r) => ({ tone: r.tone, value: fmt(r.value), label: r.label, text: `Per la tua altezza la fascia di normopeso va da ${fmt(r.min)} a ${fmt(r.max)} kg.` }),
  },
  'fabbisogno-calorico': {
    fields: [
      { name: 'sex', label: 'Sesso', options: [['f', 'Donna'], ['m', 'Uomo']] },
      { name: 'age', label: 'Età', unit: 'anni', placeholder: '40' },
      weight, height,
      { name: 'activity', label: 'Attività fisica', options: calc.ACTIVITY.map((a) => [a.id, a.label]) },
    ],
    error: 'Controlla i valori: età 18-100 anni, peso 30-300 kg, altezza 120-230 cm.',
    run: (v) => calc.calories({ sex: v.sex, age: num(v.age), weight: num(v.weight), height: num(v.height), activity: v.activity }),
    show: (r) => ({ tone: 'ok', value: `${fmt(r.total, 0)} kcal`, label: 'al giorno per mantenere il peso attuale', text: `Di queste, circa ${fmt(r.basal, 0)} kcal sono il metabolismo basale, cioè il consumo a riposo.` }),
  },
  'pressione-arteriosa': {
    fields: [
      { name: 'systolic', label: 'Massima (sistolica)', unit: 'mmHg', placeholder: '120' },
      { name: 'diastolic', label: 'Minima (diastolica)', unit: 'mmHg', placeholder: '80' },
    ],
    error: 'Controlla i valori: la massima deve essere più alta della minima (es. 120 e 80).',
    run: (v) => calc.bloodPressure({ systolic: num(v.systolic), diastolic: num(v.diastolic) }),
    show: (r) => ({ tone: r.tone, value: r.label, text: r.text, urgent: r.urgent }),
  },
  'data-del-parto': {
    fields: [lastPeriod, cycle],
    error: 'Controlla la data (non futura e degli ultimi 10 mesi) e la durata del ciclo (21-40 giorni).',
    run: (v) => calc.dueDate({ lastPeriod: v.lastPeriod, cycle: num(v.cycle) }),
    show: (r) => ({ tone: 'ok', value: day(r.date), label: 'data presunta del parto', rows: [['Oggi sei a', `${r.week} settimane e ${r.day} giorni`], ['Trimestre', `${r.trimester}°`], ['Mancano', `${r.left} giorni`]] }),
  },
  'giorni-fertili': {
    fields: [lastPeriod, cycle],
    error: 'Controlla la data e la durata del ciclo (21-40 giorni).',
    run: (v) => calc.fertileWindow({ lastPeriod: v.lastPeriod, cycle: num(v.cycle) }),
    show: (r) => ({ tone: 'ok', value: `${shortDay(r.from)} – ${shortDay(r.to)}`, label: 'giorni più fertili (stima)', rows: [['Ovulazione stimata', shortDay(r.ovulation)], ['Prossima mestruazione', shortDay(r.next)]] }),
  },
  'cicli-del-sonno': {
    fields: [{ name: 'wake', label: 'A che ora devi svegliarti?', type: 'time', initial: '07:00' }],
    error: 'Inserisci l’ora della sveglia.',
    run: (v) => calc.bedtimes({ wake: v.wake }),
    show: (r) => ({ tone: 'ok', value: r[1].time, label: `${fmt(r[1].hours)} ore di sonno, 5 cicli`, rows: [[r[0].time, `${fmt(r[0].hours)} ore, 6 cicli`], [r[2].time, `${fmt(r[2].hours)} ore, 4 cicli (poche per la maggior parte degli adulti)`]] }),
  },
  'quanta-acqua-bere': {
    fields: [{ name: 'who', label: 'Per chi?', options: [['donna', 'Donna adulta'], ['uomo', 'Uomo adulto'], ['gravidanza', 'Donna in gravidanza'], ['allattamento', 'Donna che allatta']] }],
    run: (v) => calc.water({ who: v.who }),
    show: (r) => ({ tone: 'ok', value: `${fmt(r.drinks)} litri`, label: `al giorno da bere, circa ${r.glasses} bicchieri`, text: `Il valore di riferimento è ${fmt(r.total)} litri in tutto: il resto arriva dai cibi.` }),
  },
  'rapporto-vita-altezza': {
    fields: [{ name: 'waist', label: 'Girovita', unit: 'cm', placeholder: '85' }, height],
    error: 'Controlla i valori in centimetri: girovita 40-220, altezza 120-230.',
    run: (v) => calc.waistRatio({ waist: num(v.waist), height: num(v.height) }),
    show: (r) => ({ tone: r.tone, value: fmt(r.value, 2), label: r.label, text: `Per la tua altezza il girovita dovrebbe restare sotto ${r.limit} cm.` }),
  },
};

export default function HealthTool({ id }) {
  const tool = TOOLS[id];
  const [values, setValues] = useState(() =>
    Object.fromEntries(tool.fields.map((f) => [f.name, f.initial ?? f.options?.[0][0] ?? '']))
  );
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    const r = tool.run(values);
    setError(r ? '' : tool.error);
    setResult(r ? tool.show(r) : null);
    if (r) trackEvent('tool_used', { tool: id });
  }

  const set = (name) => (e) => {
    setValues((v) => ({ ...v, [name]: e.target.value }));
    setResult(null);
    setError('');
  };

  return (
    <form className="calc" onSubmit={submit} noValidate>
      <div className="calc-fields">
        {tool.fields.map((f) => (
          <label key={f.name} className="calc-field">
            <span>{f.label}</span>
            {f.options ? (
              <select value={values[f.name]} onChange={set(f.name)}>
                {f.options.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            ) : (
              <span className="calc-input">
                <input
                  type={f.type || 'text'}
                  inputMode={f.type ? undefined : 'decimal'}
                  value={values[f.name]}
                  placeholder={f.placeholder}
                  onChange={set(f.name)}
                  autoComplete="off"
                />
                {f.unit && <em>{f.unit}</em>}
              </span>
            )}
          </label>
        ))}
      </div>
      <button type="submit" className="btn-main">Calcola</button>
      <div aria-live="polite">
        {error && <p className="calc-error">{error}</p>}
        {result && (
          <div className={`calc-result tone-${result.tone}`}>
            <p className="calc-value">{result.value}</p>
            {result.label && <p className="calc-label">{result.label}</p>}
            {result.rows && (
              <dl>
                {result.rows.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            )}
            {result.text && <p>{result.text}</p>}
            {result.urgent && <a href="tel:112" className="btn-main btn-alert">Chiama il 112</a>}
          </div>
        )}
      </div>
    </form>
  );
}
