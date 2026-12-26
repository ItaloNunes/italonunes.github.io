// DADOS FICTÍCIOS. Alunos, mensalidades desde a matrícula, 30 dias de catraca e despesas.
const Dados = (() => {
  const N = 'Ana Bruno Carla Diego Elisa Fábio Gabi Heitor Isa Jonas Kelly Lucas Maria Nando Olga Paulo Quésia Rafa Sara Tiago'.split(' '), S = ['Exemplo', 'Modelo', 'Teste', 'Amostra', 'Fictício', 'Padrão'];
  const TR = [['Treino A', [['Supino reto', 4, 10, '20 kg'], ['Remada baixa', 4, 12, '35 kg'], ['Desenvolvimento', 3, 12, '10 kg'], ['Rosca direta', 3, 12, '12 kg']]], ['Treino B', [['Agachamento', 4, 10, '30 kg'], ['Leg press', 4, 12, '90 kg'], ['Cadeira flexora', 3, 12, '25 kg'], ['Panturrilha', 4, 15, '40 kg']]]];
  const criar = (agora = Date.now()) => {
    let s = 909; const r = () => (s = s * 48271 % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(r() * (b - a + 1)), de = l => l[ri(0, l.length - 1)], H = 36e5;
    const db = { v: 1, seq: 0, semente: agora, mexido: false, planos: [], alunos: [], mensalidades: [], acessos: [], despesas: [] }, id = () => ++db.seq, zero = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d }, hoje = zero(agora), dia = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return +d };
    const mes = (t, n, x) => { const d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(x, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return zero(d) };
    db.planos = [['Mensal', 9990, 1, 0, 24], ['Manhã', 7490, 1, 5, 12], ['Trimestral', 26970, 3, 0, 24], ['Anual', 95900, 12, 0, 24]].map(([nome, preco, meses, de, ate]) => ({ id: id(), nome, preco, meses, de, ate }));
    for (let i = 0; i < 112; i++) {
      const p = db.planos[[0, 0, 0, 0, 1, 1, 2, 2, 3][ri(0, 8)]], desde = dia(i < 3 ? ri(0, 6) : ri(8, 320)) + 9 * H, tranc = i % 24 === 23, a = { id: id(), matricula: 1001 + i, nome: `${N[i % 20]} ${S[Math.floor(i / 20)]}`, fone: `(00) 90000-${String(i + 1).padStart(4, '0')}`, objetivo: de(['Condicionamento', 'Força', 'Saúde', 'Emagrecimento']), plano: p.id, desde: Math.min(desde, agora), dia: new Date(desde).getDate(), trancado: null, treinos: TR.map(([nome, l]) => ({ nome, itens: l.map(([n, se, re, c]) => ({ id: id(), nome: n, series: se, reps: re, carga: c })) })) };
      const falta = i % 8 === 4 && !tranc; let venc = zero(desde);
      for (;;) { const pago = venc + ri(0, 2) * 864e5 + ri(8, 19) * H, m = { id: id(), aluno: a.id, venc, valor: p.preco, plano: p.nome, pago: null, forma: '' }, fim = mes(venc, p.meses, a.dia); if (pago > agora || (falta && venc < dia(3) && venc > dia(29))) { db.mensalidades.push(m); break } m.pago = pago; m.forma = de(['PIX', 'PIX', 'PIX', 'Cartão', 'Cartão', 'Dinheiro']); db.mensalidades.push(m); venc = fim }
      if (tranc) { db.mensalidades.pop(); a.trancado = dia(ri(5, 40)) } db.alunos.push(a);
    }
    const ab = Object.fromEntries(db.mensalidades.filter(m => !m.pago).map(m => [m.aluno, m])), agH = new Date(agora).getHours(), podem = db.alunos.filter(a => { const p = db.planos.find(p => p.id === a.plano), m = ab[a.id]; return !a.trancado && a.desde < dia(1) && agH >= p.de && agH < p.ate && !(m && (hoje - m.venc) / 864e5 > 2) }), la = new Set(podem.filter((_, i) => i % 5 === 1).slice(0, 11).map(a => a.id)), ac = (a, data, sentido, ok = true, motivo = 'Bom treino') => db.acessos.push({ id: id(), data, aluno: a.id, sentido, ok, motivo });
    for (let d = 30; d >= 0; d--) { const sem = new Date(dia(d)).getDay(), ch = sem === 0 ? .06 : sem === 6 ? .2 : .46; for (const [i, a] of db.alunos.entries()) {
      if (a.trancado || a.desde > dia(d) || (i % 17 === 6 && d < 13) || (d === 0 && la.has(a.id)) || r() > ch) continue; const m = ab[a.id], bl = m && (dia(d) - m.venc) / 864e5 > 3.5, manha = a.plano === db.planos[1].id, h = manha || r() < .36 ? 5.5 + r() * 4.5 : 16.5 + r() * 4.5, t = dia(d) + h * H, fim = t + ri(45, 95) * 6e4;
      if (bl) { if (r() < .22 && t < agora) ac(a, t, 'entrada', false, `Atrasado há ${Math.round((dia(d) - m.venc) / 864e5)} dias`); continue } if (fim >= agora) continue; ac(a, t, 'entrada'); ac(a, fim, 'saida', true, 'Até logo') } }
    for (const a of db.alunos) if (la.has(a.id)) ac(a, agora - ri(4, 75) * 6e4, 'entrada'); db.acessos.sort((a, b) => a.data - b.data);
    const l = [['Aluguel', 'Aluguel', 210000, 5], ['Energia', 'Contas', 74000, 10], ['Água e internet', 'Contas', 28500, 12], ['Professores', 'Equipe', 198000, 5], ['Limpeza', 'Equipe', 60000, 7], ['Manutenção de esteira', 'Equipamentos', 32000, 18]]; for (let k = 2; k >= 0; k--) for (const [desc, cat, valor, x] of l) { const t = mes(agora, -k, x) + 10 * H; if (t < agora) db.despesas.push({ id: id(), data: t, desc, cat, valor: Math.round(valor * (cat === 'Contas' ? .92 + r() * .16 : 1) / 100) * 100 }) } return db;
  };
  return { criar };
})();
if (typeof module !== 'undefined') module.exports = Dados;
