// BASE. Ferramentas comuns das telas: formatação, armazenamento, janela e navegação.
const Base = (() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const val = c => (c / 100).toFixed(2).replace('.', ',');
  // "1.234,56" vira 123456 centavos
  const cent = t => { t = String(t).replace(/[^\d,.]/g, ''); if (!t) return NaN; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return Math.round(Number(t) * 100) };
  const p2 = n => String(n).padStart(2, '0');
  const hora = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dt = d => new Date(d).toLocaleDateString('pt-BR'), dh = d => `${dt(d)} ${hora(d)}`;
  const dia = (n = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return +d };
  const sem = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const opc = (l, s) => l.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(s) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const seg = (acao, l, s) => l.map(v => `<button type="button" data-a="${acao}" data-v="${esc(v)}" aria-pressed="${v === s}">${esc(v)}</button>`).join('');
  const iniciar = ({ chave, menu, telas, acoes, criar, icones, pai }) => {
    const tela = $('#tela'), caixa = $('#caixa'); let db, t, enviar = null;
    const gravar = () => { try { localStorage.setItem(chave, JSON.stringify(db)) } catch { avisar('Não foi possível salvar neste navegador.') } };
    const avisar = (m, volta) => { const el = $('#aviso'); el.textContent = m; if (volta) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Desfazer'; b.onclick = () => { el.textContent = ''; volta() }; el.append(b) } clearTimeout(t); t = setTimeout(() => el.textContent = '', volta ? 6000 : 3000) };
    // imprime só o conteúdo recebido, em papel de bobina
    const imprimir = h => { $('#papel').innerHTML = h; print() };
    const carregar = () => { try { db = JSON.parse(localStorage.getItem(chave)) } catch { } if (!db || db.v !== 1 || (!db.mexido && db.semente < dia())) { db = criar(); gravar() } };
    const rota = () => { const [h, id] = location.hash.slice(1).split('-'); return telas[h] ? [h, id && +id] : [menu[0][0]] };
    const mostrar = () => { const [h, id] = rota(), a = document.activeElement?.id, p = document.activeElement?.selectionStart, rol = [...document.querySelectorAll('.faixa[id]')].map(x => [x.id, x.scrollLeft]); tela.innerHTML = telas[h](db, id); $('#menu').innerHTML = menu.map(([k, n, c = '']) => `<a href="#${k}" class="${c}" ${k === h || [].concat(pai[h]).includes(k) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icones[k]}</svg><span>${n}</span></a>`).join(''); for (const [i, x] of rol) { const f = document.getElementById(i); if (f) f.scrollLeft = x } const e = a && document.getElementById(a); if (e && e !== document.activeElement && e.closest('#tela')) { e.focus(); try { e.setSelectionRange(p, p) } catch { } } };
    const refazer = () => { const y = scrollY; mostrar(); scrollTo(0, y) };
    const abrir = (h, fn) => { caixa.innerHTML = `<form novalidate>${h}</form>`; enviar = fn; if (!caixa.open) caixa.showModal(); else caixa.querySelector('[autofocus],input,select,button')?.focus(); caixa.scrollTop = 0 };
    const fechar = () => { caixa.close(); caixa.innerHTML = ''; enviar = null };
    const pe = ok => `<p class="err" id="ferro" role="alert"></p><div class="duo"><button type="button" class="bt" data-a="fechar">Cancelar</button><button class="bt p">${ok}</button></div>`;
    // aplica uma regra: só grava se ela não lançar erro
    const aplicar = (regra, dados) => { const x = regra(db, dados); db = x.db; gravar(); return x.r };
    const tentar = f => { try { f() } catch (e) { const el = $('#ferro') || $('#erro'); if (el) { el.textContent = e.message; el.scrollIntoView({ block: 'nearest' }) } else avisar(e.message) } };
    const app = { get db() { return db }, gravar, avisar, imprimir, mostrar, refazer, abrir, fechar, pe, aplicar, tentar };
    const todas = { fechar, restaurar: () => abrir(`<h2 id="ctitulo">Restaurar dados da demo?</h2><p>O que você registrou aqui será apagado e os dados iniciais voltam.</p>${pe('Restaurar')}`, () => { db = criar(); gravar(); fechar(); location.hash = menu[0][0]; mostrar(); avisar('Dados restaurados') }), ...acoes(app) };
    document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) tentar(() => todas[b.dataset.a]?.(b, e)) });
    caixa.addEventListener('submit', e => { e.preventDefault(); tentar(() => enviar?.()) });
    addEventListener('hashchange', () => { if (caixa.open) fechar(); mostrar(); scrollTo(0, 0) });
    addEventListener('storage', e => { if (e.key === chave && !caixa.open) { carregar(); mostrar() } });
    carregar(); mostrar(); return app;
  };
  return { $, esc, brl, val, cent, hora, dt, dh, dia, sem, opc, seg, iniciar };
})();
