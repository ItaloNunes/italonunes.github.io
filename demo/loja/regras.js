// REGRAS DE NEGÓCIO. Não conhece a tela: recebe os dados, devolve dados novos ou lança um erro.
// Dinheiro é sempre inteiro em centavos. Datas são milissegundos.
const Regras = (() => {
  const erro = m => { throw new Error(m) };
  const soma = (l, f) => l.reduce((t, x) => t + f(x), 0);
  const FORMAS = ['PIX', 'Cartão', 'Dinheiro', 'Crediário'];

  // ---- consultas: nada disso fica gravado, tudo é calculado das movimentações
  const produto = (db, id) => db.produtos.find(p => p.id === id) || erro('Produto não encontrado.');
  const estoque = (db, id, ate = Infinity) => soma(db.movs, m => m.prod === id && m.data <= ate ? m.q : 0);
  const aparelhos = (db, id) => db.aparelhos.filter(a => a.prod === id && !a.baixa);
  const reservados = (db, id) => aparelhos(db, id).filter(a => a.status === 'reservado').length;
  const disponivel = (db, id) => estoque(db, id) - reservados(db, id);
  const valorEstoque = db => soma(db.produtos, p => estoque(db, p.id) * p.custo);
  const acabando = db => db.produtos.filter(p => estoque(db, p.id) <= p.min);
  const margem = (custo, preco) => preco > 0 ? (preco - custo) / preco * 100 : 0;

  // ---- IMEI: 15 números, com o último calculado pelos outros (algoritmo de Luhn)
  const luhn = s => { let t = 0; [...s].reverse().forEach((c, i) => { let n = +c; if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9 } t += n }); return String((10 - t % 10) % 10) };
  const imeiValido = s => /^\d{15}$/.test(s) && luhn(s.slice(0, 14)) === s[14];
  const lerImeis = t => String(t || '').split(/[\n,;]+/).map(s => s.replace(/[\s.\/-]/g, '')).filter(Boolean);
  const imeiDemo = db => { let n = 500000, s; do { s = '00123456' + String(n++).padStart(6, '0'); s += luhn(s) } while (db.aparelhos.some(a => a.imei === s)); return s };

  // Toda alteração passa por aqui: trabalha numa cópia. Se der erro, os dados originais ficam intactos.
  const operacao = fn => (db, dados, agora = Date.now()) => { const c = structuredClone(db); c.mexido = true; const r = fn(c, dados, agora); return { db: c, r } };
  const id = db => ++db.seq;
  const mover = (db, m) => db.movs.push({ id: id(db), ...m });

  // O saldo não pode ficar negativo em nenhum momento do histórico
  const conferirSaldo = (db, pid) => { let s = 0; db.movs.filter(m => m.prod === pid).sort((a, b) => a.data - b.data || a.id - b.id).forEach(m => { s += m.q; if (s < 0) erro('Não havia estoque suficiente nessa data.') }) };

  const entrarAparelhos = (db, pid, texto, motivo, data) => {
    const l = lerImeis(texto); if (!l.length) erro('Informe ao menos um IMEI.');
    for (const imei of l) {
      if (!/^\d{15}$/.test(imei)) erro(`O IMEI ${imei} precisa ter 15 números.`);
      if (!imeiValido(imei)) erro(`O IMEI ${imei} é inválido. Confira os números.`);
      if (db.aparelhos.some(a => a.imei === imei)) erro(`O IMEI ${imei} já está cadastrado.`);
      const ap = id(db); db.aparelhos.push({ id: ap, prod: pid, imei, status: 'disponivel' });
      mover(db, { prod: pid, tipo: 'entrada', q: 1, motivo, data, ap });
    }
  };
  const inteiro = (v, nome, min = 0) => { const n = Number(v); if (v === '' || v == null || !Number.isInteger(n) || n < min) erro(`${nome}: informe um número inteiro${min ? ' maior que zero' : ', zero ou mais'}.`); return n };

  // ---- cadastro e edição
  const salvarProduto = operacao((db, d, agora) => {
    const nome = (d.nome || '').trim(), cat = (d.cat || '').trim();
    if (!nome) erro('Informe o nome do produto.');
    if (!cat) erro('Informe a categoria.');
    if (db.produtos.some(p => p.id !== d.id && p.nome.toLowerCase() === nome.toLowerCase())) erro('Já existe um produto com esse nome.');
    if (!Number.isInteger(d.custo) || d.custo < 0) erro('Informe um custo válido.');
    if (!Number.isInteger(d.preco) || d.preco <= 0) erro('Informe um preço válido.');
    const base = { nome, cat, custo: d.custo, preco: d.preco, min: inteiro(d.min, 'Estoque mínimo'), foto: d.foto || '' };
    if (d.id) {
      const p = produto(db, d.id); Object.assign(p, base);
      if (!p.serial) { const dif = inteiro(d.qtd, 'Quantidade') - estoque(db, p.id); if (dif) mover(db, { prod: p.id, tipo: 'ajuste', q: dif, motivo: 'Edição do cadastro', data: agora }) }
      return p.id;
    }
    const pid = id(db); db.produtos.push({ id: pid, serial: !!d.serial, criado: agora, ...base });
    if (d.serial) { if (lerImeis(d.imeis).length) entrarAparelhos(db, pid, d.imeis, 'Estoque inicial', agora) }
    else { const q = inteiro(d.qtd, 'Quantidade'); if (q) mover(db, { prod: pid, tipo: 'entrada', q, motivo: 'Estoque inicial', data: agora }) }
    return pid;
  });

  // ---- entrada, saída e ajuste
  const movimentar = operacao((db, d, agora) => {
    const p = produto(db, d.prod), motivo = (d.motivo || '').trim(), data = d.data || agora;
    if (!motivo) erro('Informe o motivo.');
    if (!(data <= agora)) erro('A data não pode ser futura.');
    if (p.serial) {
      if (d.tipo === 'entrada') entrarAparelhos(db, p.id, d.imeis, motivo, data);
      else if (d.tipo === 'saida') {
        const a = db.aparelhos.find(a => a.id === d.ap && a.prod === p.id && !a.baixa) || erro('Escolha o aparelho.');
        if (a.status !== 'disponivel') erro('Só é possível dar saída em aparelho disponível.');
        if (data < db.movs.find(m => m.ap === a.id && m.tipo === 'entrada').data) erro('A saída não pode ser anterior à entrada do aparelho.');
        a.baixa = true; mover(db, { prod: p.id, tipo: 'saida', q: -1, motivo, data, ap: a.id });
      } else erro('Em celulares, use entrada ou saída de cada aparelho.');
    } else if (d.tipo === 'ajuste') {
      const dif = inteiro(d.q, 'Quantidade contada') - estoque(db, p.id, data);
      if (!dif) erro('A quantidade contada é igual ao estoque. Nada a ajustar.');
      mover(db, { prod: p.id, tipo: 'ajuste', q: dif, motivo, data });
    } else {
      const q = inteiro(d.q, 'Quantidade', 1);
      if (d.tipo === 'saida' && q > estoque(db, p.id)) erro(`Só há ${estoque(db, p.id)} em estoque.`);
      mover(db, { prod: p.id, tipo: d.tipo === 'saida' ? 'saida' : 'entrada', q: d.tipo === 'saida' ? -q : q, motivo, data });
    }
    conferirSaldo(db, p.id);
  });

  const reservar = operacao((db, { ap }) => {
    const a = db.aparelhos.find(a => a.id === ap && !a.baixa) || erro('Aparelho não encontrado.');
    if (a.status === 'vendido') erro('Este aparelho já foi vendido.');
    a.status = a.status === 'reservado' ? 'disponivel' : 'reservado';
  });

  // ---- venda
  const calcular = (db, itens, descTipo, desc) => {
    const subtotal = soma(itens, i => produto(db, i.prod).preco * i.q);
    const desconto = descTipo === '%' ? Math.round(subtotal * (desc || 0) / 100) : (desc || 0);
    return { subtotal, desconto, total: subtotal - desconto };
  };
  const vender = operacao((db, d, agora) => {
    if (!d.itens.length) erro('O carrinho está vazio.');
    if (!FORMAS.includes(d.forma)) erro('Escolha a forma de pagamento.');
    const { subtotal, desconto, total } = calcular(db, d.itens, d.descTipo, d.desc);
    if (!Number.isFinite(desconto) || desconto < 0 || desconto > subtotal) erro('O desconto não pode ser maior que o subtotal.');
    const cliente = (d.cliente || '').trim(), parcelas = d.forma === 'Crediário' ? Number(d.parcelas) : 1;
    if (d.forma === 'Crediário' && !cliente) erro('No crediário, informe o cliente.');
    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12) erro('Escolha de 1 a 12 parcelas.');
    const pedido = {}; for (const i of d.itens) pedido[i.prod] = (pedido[i.prod] || 0) + inteiro(i.q, 'Quantidade', 1);
    for (const pid in pedido) { const p = produto(db, +pid), n = disponivel(db, p.id); if (pedido[pid] > n) erro(`${p.nome}: só há ${n} disponível para venda.`) }
    const venda = { id: id(db), num: ++db.numVenda, data: agora, forma: d.forma, parcelas, cliente, subtotal, desconto, total, itens: [] };
    let resto = desconto;
    d.itens.forEach((i, n) => {
      const p = produto(db, i.prod), bruto = p.preco * i.q;
      // o desconto é dividido entre os itens e a última linha recebe a sobra dos centavos
      const parte = n === d.itens.length - 1 ? resto : Math.min(resto, Math.floor(desconto * bruto / subtotal)); resto -= parte;
      const item = { prod: p.id, nome: p.nome, q: i.q, preco: p.preco, custo: p.custo, liquido: bruto - parte };
      if (p.serial) {
        const a = db.aparelhos.find(a => a.id === i.ap && a.prod === p.id && !a.baixa);
        if (!a || i.q !== 1) erro(`${p.nome}: escolha o aparelho pelo IMEI.`);
        if (a.status !== 'disponivel') erro(`O aparelho ${a.imei} não está disponível.`);
        a.status = 'vendido'; a.venda = venda.id; item.ap = a.id; item.imei = a.imei;
      }
      venda.itens.push(item);
      mover(db, { prod: p.id, tipo: 'venda', q: -i.q, motivo: `Venda ${venda.num}`, data: agora, venda: venda.id, ap: item.ap });
    });
    db.vendas.push(venda); return venda;
  });

  // ---- relatório: o Início usa esta mesma função com o dia de hoje, por isso os números batem
  const relatorio = (db, ini, fim) => {
    const vendas = db.vendas.filter(v => v.data >= ini && v.data <= fim), mapa = {};
    for (const v of vendas) for (const i of v.itens) {
      const x = mapa[i.prod] ||= { prod: i.prod, q: 0, faturado: 0, lucro: 0 };
      x.q += i.q; x.faturado += i.liquido; x.lucro += i.liquido - i.custo * i.q;
    }
    const itens = Object.values(mapa).sort((a, b) => b.q - a.q || b.faturado - a.faturado);
    return { vendas, itens, faturado: soma(vendas, v => v.total), lucro: soma(itens, i => i.lucro), unidades: soma(itens, i => i.q) };
  };
  const parados = (db, agora = Date.now(), dias = 30) => db.produtos.map(p => {
    const ult = Math.max(0, ...db.movs.filter(m => m.prod === p.id && m.tipo === 'venda').map(m => m.data));
    return { p, q: estoque(db, p.id), dias: Math.floor((agora - (ult || p.criado)) / 864e5), vendeu: !!ult };
  }).filter(x => x.q > 0 && x.dias >= dias).sort((a, b) => b.dias - a.dias);

  return { FORMAS, produto, estoque, aparelhos, reservados, disponivel, valorEstoque, acabando, margem, luhn, imeiValido, imeiDemo, salvarProduto, movimentar, reservar, calcular, vender, relatorio, parados };
})();
if (typeof module !== 'undefined') module.exports = Regras;
