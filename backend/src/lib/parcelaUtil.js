const { diaLocalDeAgora, diaDoVencimento, DIA_EM_MS } = require('./dataUtil');

// RF09: calcula o valor e a data de cada parcela. Trabalha em centavos pra
// evitar erro de ponto flutuante; a última parcela absorve o arredondamento
// (ex: R$680,00 em 3x -> 226,67 / 226,67 / 226,66 — igual ao mockup da Tela 5).
function calcularParcelas(valorTotal, numParcelas, dataInicio, intervaloDias = 30) {
  const totalCentavos = Math.round(Number(valorTotal) * 100);
  const baseCentavos = Math.round(totalCentavos / numParcelas);
  const restoCentavos = totalCentavos - baseCentavos * numParcelas;

  return Array.from({ length: numParcelas }, (_, indice) => {
    const numero = indice + 1;
    const centavos = numero === numParcelas ? baseCentavos + restoCentavos : baseCentavos;
    const vencimento = new Date(dataInicio.getTime() + indice * intervaloDias * DIA_EM_MS);

    return { numero, valor: centavos / 100, vencimento };
  });
}

// RF12, RN01: status é derivado, não armazenado — evita ficar desatualizado.
// Compara por dia (fuso de Brasília), não por instante exato: comparar
// instantes fazia uma parcela que vence hoje virar ATRASADO entre 21h-00h em
// Brasília (já é "amanhã" em UTC nesse intervalo).
function statusParcela(parcela, agora = new Date()) {
  if (parcela.pagoEm) return 'PAGO';
  if (diaDoVencimento(parcela.vencimento) < diaLocalDeAgora(agora)) return 'ATRASADO';
  return 'PENDENTE';
}

// Quantos dias de atraso uma parcela tem, no mesmo fuso (Brasília) usado por
// statusParcela. Só faz sentido chamar quando a parcela já está ATRASADO.
function diasEmAtraso(parcela, agora = new Date()) {
  const vencimentoMs = new Date(diaDoVencimento(parcela.vencimento)).getTime();
  const hojeMs = new Date(diaLocalDeAgora(agora)).getTime();
  return Math.floor((hojeMs - vencimentoMs) / DIA_EM_MS);
}

module.exports = { calcularParcelas, statusParcela, diasEmAtraso };
