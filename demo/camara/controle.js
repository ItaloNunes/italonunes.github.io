// As mesmas regras do controle.h, para o simulador. O teste compara os dois passo a passo.
const Controle = (() => {
  const LIGA = 3, DESLIGA = 1, LIMITE = 6, DESCANSO = 5, QUENTE = 10, PORTA = 3, ruim = t => !(t > -50 && t < 80);
  const novo = () => ({ compressor: false, tempo: DESCANSO, quente: 0, aberta: 0, alarme: 0 });
  const passo = (e, t, porta) => {
    e.tempo++; const antes = e.compressor;
    if (ruim(t)) { if (e.compressor && e.tempo >= 10) e.compressor = false; else if (!e.compressor && e.tempo >= 15) e.compressor = true }
    else if (e.compressor && t <= DESLIGA) e.compressor = false; else if (!e.compressor && t >= LIGA && e.tempo >= DESCANSO) e.compressor = true;
    if (antes !== e.compressor) e.tempo = 0;
    e.quente = !ruim(t) && t > LIMITE ? e.quente + 1 : 0; e.aberta = porta ? e.aberta + 1 : 0;
    e.alarme = ruim(t) ? 3 : e.quente >= QUENTE ? 2 : e.aberta >= PORTA ? 1 : 0; return e;
  };
  return { LIGA, DESLIGA, LIMITE, ruim, novo, passo };
})();
if (typeof module !== 'undefined') module.exports = Controle;
