// Le chiamate contemporanee condividono la stessa lettura invece di ripeterla.
// Un errore non resta memorizzato: la chiamata successiva riprova.
//   keep: conserva anche il risultato (per la durata del processo).
export function shareInFlight(fn, { keep = false } = {}) {
  let pending = null;
  return () => {
    if (!pending) {
      const run = fn();
      pending = run;
      const clear = () => {
        if (pending === run) pending = null;
      };
      run.then(keep ? () => {} : clear, clear);
    }
    return pending;
  };
}
