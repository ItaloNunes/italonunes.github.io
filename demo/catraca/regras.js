// REGRAS DA ACADEMIA. Não conhece a tela: recebe os dados, devolve dados novos ou lança um erro.
// Dinheiro é inteiro em centavos. Ninguém marca aluno como bloqueado: a situação é calculada pelas mensalidades.
const Regras = (() => {
  const erro = m => { throw new Error(m) }, soma = (l, f) => l.reduce((t, x) => t + f(x), 0), DIA = 864e5, TOLERANCIA = 3, FORMAS = ['PIX', 'Cartão', 'Dinheiro'], PERMANENCIA = 4 * 36e5;
  const achar = (l, id, n) => l.find(x => x.id === id) || erro(`${n} não encontrado.`), aluno = (db, id) => achar(db.alunos, id, 'Aluno'), plano = (db, id) => achar(db.planos, id, 'Plano');
  const zero = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d }, dias = (a, b) => Math.round((zero(b) - zero(a)) / DIA);
  // soma meses a partir do dia original, para 31/01 virar 28/02 e voltar a 31/03
  const maisMeses = (t, n, dia = new Date(t).getDate()) => { const d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return zero(d) };

  // ---- SITUAÇÃO DO ALUNO: catraca, cadastro e financeiro usam a mesma função
  const aberta = (db, id) => db.mensalidades.find(m => m.aluno === id && !m.pago);
  const situacao = (db, a, agora = Date.now()) => {
    if (a.trancado) return { cod: 'trancado', texto: 'Trancado', passa: false }; const m = aberta(db, a.id); if (!m) return { cod: 'dia', texto: 'Em dia', passa: true };
    const n = dias(m.venc, agora); if (n > TOLERANCIA) return { cod: 'bloqueado', texto: `Atrasado há ${n} dias`, passa: false, m }; if (n > 0) return { cod: 'atraso', texto: `Venceu há ${n} ${n === 1 ? 'dia' : 'dias'}`, passa: true, m }; if (n > -4) return { cod: 'vence', texto: n ? `Vence em ${-n} ${n === -1 ? 'dia' : 'dias'}` : 'Vence hoje', passa: true, m }; return { cod: 'dia', texto: 'Em dia', passa: true, m };
  };
  // está dentro quem entrou e não saiu nas últimas 4 horas (a saída pode ter sido esquecida)
  const dentro = (db, agora = Date.now()) => { const u = {}; for (const x of db.acessos) if (x.ok && x.data <= agora && (!u[x.aluno] || x.data >= u[x.aluno].data)) u[x.aluno] = x; return Object.values(u).filter(x => x.sentido === 'entrada' && agora - x.data < PERMANENCIA) };

  const operacao = fn => (db, dados, agora = Date.now()) => { const c = structuredClone(db); c.mexido = true; const r = fn(c, dados, agora); return { db: c, r } };
  const id = db => ++db.seq;

  // ---- CATRACA: toda tentativa fica registrada, inclusive a negada
  const passar = operacao((db, d, agora) => {
    const a = db.alunos.find(a => a.matricula === Number(d.matricula)) || erro('Matrícula não encontrada.'), esta = dentro(db, agora).some(x => x.aluno === a.id), reg = (ok, motivo) => { db.acessos.push({ id: id(db), data: agora, aluno: a.id, sentido: d.sentido, ok, motivo }); return { ok, motivo, aluno: a } };
    if (d.sentido === 'saida') return reg(true, esta ? 'Até logo' : 'Saída sem entrada registrada'); // sair nunca é negado
    if (esta) return reg(false, 'Já está dentro'); const s = situacao(db, a, agora); if (!s.passa) return reg(false, s.texto);
    const p = plano(db, a.plano), h = new Date(agora).getHours(); if (h < p.de || h >= p.ate) return reg(false, `Plano ${p.nome} entra das ${p.de}h às ${p.ate}h`); return reg(true, s.cod === 'dia' ? 'Bom treino' : s.texto);
  });
  const liberar = operacao((db, d, agora) => { const a = aluno(db, d.aluno); if (!(d.motivo || '').trim()) erro('Informe o motivo.'); if (dentro(db, agora).some(x => x.aluno === a.id)) erro('O aluno já está dentro.'); db.acessos.push({ id: id(db), data: agora, aluno: a.id, sentido: 'entrada', ok: true, motivo: d.motivo.trim(), manual: true }); return a });

  // ---- ALUNOS
  const novaMens = (db, a, venc) => { const p = plano(db, a.plano); db.mensalidades.push({ id: id(db), aluno: a.id, venc: zero(venc), valor: p.preco, plano: p.nome, pago: null, forma: '' }) };
  const dadosAluno = (db, d) => { const nome = (d.nome || '').trim(); if (nome.length < 3) erro('Informe o nome do aluno.'); if (db.alunos.some(a => a.id !== d.id && a.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um aluno com esse nome.'); plano(db, d.plano); return { nome, fone: (d.fone || '').trim(), objetivo: d.objetivo || '', plano: d.plano } };
  const matricular = operacao((db, d, agora) => { const a = { id: id(db), matricula: Math.max(1000, ...db.alunos.map(a => a.matricula)) + 1, desde: agora, dia: new Date(agora).getDate(), trancado: null, treinos: [], ...dadosAluno(db, d) }; db.alunos.push(a); novaMens(db, a, agora); return a });
  const editar = operacao((db, d) => { const a = aluno(db, d.id); Object.assign(a, dadosAluno(db, d)); return a }); // o plano novo vale a partir da próxima mensalidade
  const trancar = operacao((db, d, agora) => { const a = aluno(db, d.aluno), m = aberta(db, a.id); if (a.trancado) erro('A matrícula já está trancada.'); if (m && dias(m.venc, agora) > 0) erro('Receba a mensalidade atrasada antes de trancar.'); db.mensalidades = db.mensalidades.filter(x => x !== m); a.trancado = agora });
  const reativar = operacao((db, d, agora) => { const a = aluno(db, d.aluno); if (!a.trancado) erro('A matrícula já está ativa.'); a.trancado = null; a.dia = new Date(agora).getDate(); novaMens(db, a, agora) });

  // ---- FINANCEIRO: ao receber, a próxima mensalidade nasce sozinha e a catraca libera
  const receber = operacao((db, d, agora) => { const m = achar(db.mensalidades, d.mensalidade, 'Mensalidade'); if (m.pago) erro('Esta mensalidade já foi paga.'); if (!FORMAS.includes(d.forma)) erro('Escolha a forma de pagamento.'); m.pago = agora; m.forma = d.forma; const a = aluno(db, m.aluno), meses = db.planos.find(p => p.nome === m.plano)?.meses || plano(db, a.plano).meses; novaMens(db, a, maisMeses(m.venc, meses, a.dia)); return m });
  const gastar = operacao((db, d, agora) => { if (!(d.desc || '').trim()) erro('Informe a descrição.'); if (!Number.isInteger(d.valor) || d.valor <= 0) erro('Informe um valor válido.'); db.despesas.push({ id: id(db), data: agora, desc: d.desc.trim(), cat: d.cat || 'Outros', valor: d.valor }) });
  const salvarPlano = operacao((db, d) => { const nome = (d.nome || '').trim(), n = v => Number.isInteger(+v) && v !== ''; if (!nome) erro('Informe o nome do plano.'); if (db.planos.some(p => p.id !== d.id && p.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um plano com esse nome.'); if (!Number.isInteger(d.preco) || d.preco <= 0) erro('Informe um preço válido.'); if (!n(d.meses) || +d.meses < 1 || +d.meses > 12) erro('A duração vai de 1 a 12 meses.'); if (!n(d.de) || !n(d.ate) || +d.de < 0 || +d.ate > 24 || +d.de >= +d.ate) erro('Confira o horário do plano.'); const b = { nome, preco: d.preco, meses: +d.meses, de: +d.de, ate: +d.ate }; if (d.id) { const p = plano(db, d.id); if (p.nome !== nome) for (const m of db.mensalidades) if (m.plano === p.nome) m.plano = nome; Object.assign(p, b); return p.id } const p = { id: id(db), ...b }; db.planos.push(p); return p.id });

  // ---- TREINO
  const exercicio = operacao((db, d) => { const a = aluno(db, d.aluno); if (!(d.nome || '').trim()) erro('Informe o exercício.'); const s = +d.series, r = +d.reps; if (!Number.isInteger(s) || s < 1 || s > 10) erro('As séries vão de 1 a 10.'); if (!Number.isInteger(r) || r < 1 || r > 100) erro('As repetições vão de 1 a 100.'); let t = a.treinos.find(t => t.nome === d.treino); if (!t) a.treinos.push(t = { nome: d.treino, itens: [] }); t.itens.push({ id: id(db), nome: d.nome.trim(), series: s, reps: r, carga: (d.carga || '').trim() }) });
  const tirarExercicio = operacao((db, d) => { const a = aluno(db, d.aluno); for (const t of a.treinos) t.itens = t.itens.filter(i => i.id !== d.item); a.treinos = a.treinos.filter(t => t.itens.length) });

  // ---- RELATÓRIOS: Início e Financeiro usam a mesma função
  const resumo = (db, ini, fim) => { const ok = t => t >= ini && t <= fim, rec = db.mensalidades.filter(m => m.pago && ok(m.pago)), desp = db.despesas.filter(d => ok(d.data)), formas = Object.fromEntries(FORMAS.map(f => [f, 0])), planos = {}, cats = {}; for (const m of rec) { formas[m.forma] += m.valor; planos[m.plano] = (planos[m.plano] || 0) + m.valor } for (const d of desp) cats[d.cat] = (cats[d.cat] || 0) + d.valor; const recebido = soma(rec, m => m.valor), gasto = soma(desp, d => d.valor); return { rec, desp, formas, planos, cats, recebido, gasto, saldo: recebido - gasto } };
  const atrasadas = (db, agora = Date.now()) => db.mensalidades.filter(m => !m.pago && dias(m.venc, agora) > 0).sort((a, b) => a.venc - b.venc), aVencer = (db, agora = Date.now(), n = 7) => db.mensalidades.filter(m => { const d = dias(agora, m.venc); return !m.pago && d >= 0 && d <= n }).sort((a, b) => a.venc - b.venc);
  const movimento = (db, ini, fim) => { const h = Array(24).fill(0); let entradas = 0, negadas = 0; for (const x of db.acessos) if (x.sentido === 'entrada' && x.data >= ini && x.data <= fim) { if (x.ok) { h[new Date(x.data).getHours()]++; entradas++ } else negadas++ } return { h, entradas, negadas } };
  // quem paga e não aparece costuma cancelar
  const sumidos = (db, agora = Date.now(), n = 10) => { const u = {}; for (const x of db.acessos) if (x.ok) u[x.aluno] = Math.max(u[x.aluno] || 0, x.data); return db.alunos.filter(a => !a.trancado).map(a => ({ a, dias: dias(u[a.id] || a.desde, agora) })).filter(x => x.dias >= n).sort((a, b) => b.dias - a.dias) };
  return { TOLERANCIA, FORMAS, DIA, aluno, plano, zero, dias, maisMeses, aberta, situacao, dentro, passar, liberar, matricular, editar, trancar, reativar, receber, gastar, salvarPlano, exercicio, tirarExercicio, resumo, atrasadas, aVencer, movimento, sumidos };
})();
if (typeof module !== 'undefined') module.exports = Regras;
