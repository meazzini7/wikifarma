// Regole del controllo sintomi che NON dipendono dall'AI (puro, testato).
import { escapeHtml } from './sanitizeHtml';

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'");

const SELF_HARM = /suicid|uccidermi|ammazzarmi|togliermi la vita|farla finita|farmi del male|autolesion|non voglio piu vivere|voglia di morire|voglio morire/;

const RED_FLAGS = [
  /(dolor|oppression|un peso|fitt[ae]|strett[ae]|fa male).{0,25}(\b(al|sul|nel|il)) (petto|torace)|infarto/,
  /non riesco a respirare|fatica a respirare|difficolta (a respirare|respiratori)|manca (il|l')\s?(respiro|aria)|soffoc/,
  /(bocca|viso|faccia).{0,12}stort|stort.{0,8}(bocca|viso|faccia)|paralisi|non (muovo|sento|riesco a muovere) .{0,14}(braccio|gamba|lato)|non riesco a parlare|parlo male all'improvviso|\bictus\b/,
  /perso (i sensi|conoscenza)|svenut[oa]|convulsion|non si sveglia/,
  /(vomit|toss|sputo).{0,14}sangue|sangue.{0,14}(vomit|tosse)|feci nere|emorragia|sangue che non si ferma/,
  /gonfi.{0,20}(lingua|gola|labbra)|(lingua|labbra) (gonfi|si gonfi)|anafila/,
  /mal di testa.{0,30}(peggiore|improvviso e fortissimo|mai avuto)|collo rigido|rigidita (del collo|nucale)/,
  /overdose|avvelen|ho ingerito|troppe pastiglie|troppe pillole/,
];

// 'crisis' | 'emergency' | null
export function redFlag(text) {
  const t = norm(text);
  if (SELF_HARM.test(t)) return 'crisis';
  return RED_FLAGS.some((re) => re.test(t)) ? 'emergency' : null;
}

export const LEVELS = {
  emergency: { label: 'Chiama subito il 112', tone: 'bad' },
  soon: { label: 'Senti un medico oggi', tone: 'warn' },
  doctor: { label: 'Prenota una visita dal medico', tone: 'warn' },
  home: { label: 'Di solito si gestisce a casa', tone: 'ok' },
};

const list = (v, max) => (Array.isArray(v) ? v.map((x) => String(x || '').trim().slice(0, 300)).filter(Boolean).slice(0, max) : []);

// Risposta JSON del modello -> oggetto sicuro, oppure null se inutilizzabile.
export function parseAnswer(raw) {
  let data;
  try {
    const s = String(raw || '');
    data = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
  const summary = String(data?.riepilogo || '').trim().slice(0, 600);
  const out = {
    level: { emergenza: 'emergency', oggi: 'soon', medico: 'doctor', casa: 'home' }[data?.urgenza],
    summary,
    causes: list(data?.possibili_cause, 4),
    todo: list(data?.cosa_fare, 6),
    alarm: list(data?.quando_preoccuparsi, 5),
    keywords: list(data?.parole_chiave, 4).map((k) => k.slice(0, 40)),
  };
  return out.level && summary && out.todo.length ? out : null;
}

// Versione HTML (tutto con escape) per lo storico salvato nel profilo.
export function answerHtml(a) {
  const ul = (title, items) => (items.length ? `<h4>${title}</h4><ul>${items.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : '');
  return `<p><strong>${escapeHtml(LEVELS[a.level].label)}</strong></p><p>${escapeHtml(a.summary)}</p>${ul('Possibili cause', a.causes)}${ul('Cosa puoi fare', a.todo)}${ul('Quando preoccuparsi', a.alarm)}`;
}
