// PAINEL. Desenha as leituras e roda o simulador: cada segundo vale um minuto.
const Painel = cfg => {
  const $ = s => document.querySelector(s), H = [], ev = []; let min = 8 * 60, on = true;
  const hora = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, anotar = t => { ev.unshift([hora(min), t]); ev.length = Math.min(ev.length, 40) };
  const graf = () => { const [a, b] = cfg.faixa, W = 600, A = 170, x = i => i * W / 119, y = v => A - (Math.max(a, Math.min(b, v)) - a) / (b - a) * A, d = H.slice(-120);
    return `<svg viewBox="0 0 ${W} ${A}" preserveAspectRatio="none" role="img" aria-label="Leituras das últimas duas horas">${cfg.linhas.map(v => `<path d="M0 ${y(v)}H${W}" stroke="var(--mu)" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity=".7"/>`).join('')}${cfg.series.map((s, k) => { let p = '', m = 1; d.forEach((r, i) => { if (r[k] == null) m = 1; else { p += (m ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(r[k]).toFixed(1); m = 0 } }); return `<path d="${p}" fill="none" stroke="${s[1]}" stroke-width="2.500" vector-effect="non-scaling-stroke"/>` }).join('')}</svg><div class="leg">${cfg.series.map(s => `<small><i style="background:${s[1]}"></i>${s[0]}</small>`).join('')}<small>${cfg.legenda}</small></div>` };
  const ver = () => { const e = cfg.estado(); $('#hora').textContent = hora(min); $('#est').className = 'est' + (e.alarme ? ' al' : ''); $('#est').innerHTML = `<span><b>${e.titulo}</b><small>${e.texto}</small></span>`; $('#set').innerHTML = e.cartoes.map(c => `<div class="${c[3] ? 'on' : ''}"><small>${c[0]}</small><b>${c[1]}</b><small>${c[2]}</small></div>`).join(''); $('#graf').innerHTML = graf(); $('#ev').innerHTML = ev.slice(0, 6).map(v => `<li>${v[1]}<span>${v[0]}</span></li>`).join('') || '<li>Nenhum evento.</li>'; document.querySelectorAll('[data-b]').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === 'pausa' ? !on : !!cfg.botoes[b.dataset.b][1]())) };
  const minuto = () => { min++; H.push(cfg.minuto(anotar)); if (H.length > 120) H.shift() };
  $('#ct').innerHTML = Object.entries(cfg.botoes).map(([k, b]) => `<button data-b="${k}">${b[0]}</button>`).join('') + '<button data-b="pausa">Pausar</button>';
  $('#ct').onclick = e => { const k = e.target.dataset.b; if (!k) return; if (k === 'pausa') on = !on; else cfg.botoes[k][2](anotar); ver() };
  for (let i = 0; i < 120; i++) minuto(); ver(); setInterval(() => { if (on && !document.hidden) { minuto(); ver() } }, 1000);
  window.avancar = n => { on = false; for (let i = 0; i < n; i++) minuto(); ver() };
};
