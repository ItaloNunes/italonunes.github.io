// As mesmas regras do controle.h, para o simulador. O teste compara os dois passo a passo.
const Controle = (() => {
  const SETORES = 3, LIMITE = 20, DESCANSO = 15, SECO = 35, UMIDO = 60, ruim = u => !(u >= 0 && u <= 100);
  const novo = () => ({ valvula: -1, minutos: 0, espera: [0, 0, 0], alarme: 0 });
  const passo = (e, u, agua) => {
    for (let i = 0; i < SETORES; i++) if (e.espera[i] > 0) e.espera[i]--;
    if (e.valvula >= 0) { const v = e.valvula; e.minutos++; if (!agua || ruim(u[v]) || u[v] >= UMIDO) e.valvula = -1; else if (e.minutos >= LIMITE) { e.valvula = -1; e.espera[v] = DESCANSO } }
    if (e.valvula < 0 && agua) { let s = -1; for (let i = 0; i < SETORES; i++) if (!ruim(u[i]) && u[i] < SECO && !e.espera[i] && (s < 0 || u[i] < u[s])) s = i; if (s >= 0) { e.valvula = s; e.minutos = 0 } }
    e.alarme = !agua ? 2 : u.some(ruim) ? 1 : 0; return e;
  };
  return { SECO, UMIDO, LIMITE, ruim, novo, passo };
})();
if (typeof module !== 'undefined') module.exports = Controle;
