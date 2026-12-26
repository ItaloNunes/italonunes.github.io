// REGRAS DA MÁQUINA. Recebe volante, pedal e sensores, e decide o que mandar para os motores.
// Não conhece a tela nem a comunicação, por isso é testada sem a máquina.
const Controle = (() => {
  const BASE = { colheita: 180, transporte: 90 }, MAXV = { colheita: 3, transporte: 8 }, CURVA = 30, GIRO = 25, FOLGA = 12, DIF = 5, GER = 1500; // graus, km/h, graus por segundo, diferença máxima entre rodas do mesmo eixo, watts do gerador
  const limita = (v, a, b) => Math.max(a, Math.min(b, v)), rumo = (v, alvo, p) => v + limita(alvo - v, -p, p);
  const novo = () => ({ modo: 'colheita', rodas: [180, 180, 180, 180], vel: 0, bateria: 78, solar: 0, consumo: 0, gerador: 0, dif: 0, alarme: '', horas: 1284.2 });
  // ent: { volante -1 a 1, pedal 0 a 1, sol 0 a 1, parada, com, presa: número da roda que não gira ou -1 }
  const passo = (e, ent, dt) => {
    const base = BASE[e.modo], giro = limita(ent.volante, -1, 1) * CURVA, alvo = [base + giro, base + giro, base - giro, base - giro]; // as rodas de trás giram ao contrário
    const livre = ent.com && !ent.parada && e.bateria > 5; if (livre) e.rodas = e.rodas.map((r, i) => {
      const par = e.rodas[i ^ 1], v = rumo(r, alvo[i], GIRO * dt); if (i === ent.presa) return r;
      return Math.abs(v - par) > DIF && Math.abs(v - par) > Math.abs(r - par) ? r : v; // a roda espera a companheira do mesmo eixo
    });
    e.dif = Math.max(Math.abs(e.rodas[0] - e.rodas[1]), Math.abs(e.rodas[2] - e.rodas[3])); const travada = ent.presa >= 0 && e.dif > DIF - 1;
    e.erro = Math.max(...e.rodas.map((r, i) => Math.abs(r - alvo[i])));
    const pode = livre && !travada && Math.max(...e.rodas.map(r => Math.abs(r - base))) <= CURVA + FOLGA, quer = pode ? limita(ent.pedal, 0, 1) * MAXV[e.modo] : 0;
    e.vel = rumo(e.vel, quer, (ent.parada ? 12 : quer > e.vel ? 1.5 : 4) * dt); if (e.vel < .01) e.vel = 0;
    e.solar = Math.round(limita(ent.sol, 0, 1) * 2400); e.gerador = ent.sol < .25 && e.bateria < 95 || e.gerador && ent.sol < .35 && e.bateria < 100 ? GER : 0; e.consumo = Math.round(180 + e.vel * 420 + (e.erro > 1 && livre ? 300 : 0)); e.bateria = limita(e.bateria + (e.solar + e.gerador - e.consumo) * dt / 3600 / 9600 * 100 * 60, 0, 100); // a bateria anda 60 vezes mais rápido na simulação
    e.horas += dt / 3600; e.alarme = ent.parada ? 'parada' : !ent.com ? 'com' : travada ? 'roda' : e.bateria <= 5 ? 'bateria' : ''; return e;
  };
  // só muda de modo com a máquina parada
  const mudar = (e, modo) => { if (!BASE[modo]) return 'Modo inválido.'; if (e.vel > 0) return 'Pare a máquina para mudar de modo.'; e.modo = modo; return '' };
  return { BASE, novo, passo, mudar };
})();
if (typeof module !== 'undefined') module.exports = Controle;
