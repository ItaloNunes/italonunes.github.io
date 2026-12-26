// REGRAS DA CALIBRADORA. Cada fruto é pesado e sai no canal do seu calibre.
const Controle = (() => {
  const CAPACIDADE = 60; // frutos que cabem na mesa de cada saída
  const novo = () => ({ ligada: false, faixas: [['Tipo 5', 1850], ['Tipo 6', 1550], ['Tipo 8', 1150], ['Tipo 10', 900]], total: [0, 0, 0, 0, 0], mesa: [0, 0, 0, 0, 0], peso: 0, cheia: -1, alarme: '' });
  // devolve o número da saída. A última é a de refugo
  const calibre = (e, g) => { if (!(g > 0)) return 4; const i = e.faixas.findIndex(f => g >= f[1]); return i < 0 ? 4 : i };
  const passar = (e, g) => { if (!e.ligada) return -1; const s = calibre(e, g); e.total[s]++; e.mesa[s]++; e.peso += Math.max(0, g || 0); if (s < 4 && e.mesa[s] >= CAPACIDADE) { e.cheia = s; e.ligada = false; e.alarme = 'cheia' } return s };
  const ligar = e => { if (e.alarme === 'com') return 'Sem comunicação com o CLP.'; if (e.mesa.slice(0, 4).some(m => m >= CAPACIDADE)) return 'Esvazie a saída cheia antes de ligar.'; e.ligada = true; e.alarme = ''; e.cheia = -1; return '' };
  const parar = (e, motivo = '') => { e.ligada = false; e.alarme = motivo };
  const esvaziar = (e, s) => { e.mesa[s] = 0; if (e.cheia === s) { e.cheia = -1; if (e.alarme === 'cheia') e.alarme = '' } };
  // o limite de um calibre não pode encostar no do vizinho
  const ajustar = (e, i, g) => { if (e.ligada) return 'Pare a máquina para mudar o calibre.'; const de = i < 3 ? e.faixas[i + 1][1] + 50 : 300, ate = i ? e.faixas[i - 1][1] - 50 : 3000; if (!Number.isInteger(g) || g < de || g > ate) return `Use entre ${de} g e ${ate} g.`; e.faixas[i][1] = g; return '' };
  return { CAPACIDADE, novo, calibre, passar, ligar, parar, esvaziar, ajustar };
})();
if (typeof module !== 'undefined') module.exports = Controle;
