const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const funcionarioRoutes = require('./routes/funcionarioRoutes');
const clienteRoutes = require('./routes/clienteRoutes');
const vendaRoutes = require('./routes/vendaRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const categoriaRoutes = require('./routes/categoriaRoutes');
const fornecedorRoutes = require('./routes/fornecedorRoutes');
const produtoRoutes = require('./routes/produtoRoutes');
const inventarioRoutes = require('./routes/inventarioRoutes');
const configuracaoRoutes = require('./routes/configuracaoRoutes');
const relatorioRoutes = require('./routes/relatorioRoutes');
const { tratarErros } = require('./middlewares/errorHandler');
const { register, medirRequisicoes } = require('./lib/metrics');

if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL) {
  throw new Error('FRONTEND_URL precisa estar configurada em produção (usada pelo CORS).');
}

const app = express();
app.disable('x-powered-by');

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(medirRequisicoes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use('/auth', authRoutes);
app.use('/funcionarios', funcionarioRoutes);
app.use('/clientes', clienteRoutes);
app.use('/vendas', vendaRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/categorias', categoriaRoutes);
app.use('/fornecedores', fornecedorRoutes);
app.use('/produtos', produtoRoutes);
app.use('/inventarios', inventarioRoutes);
app.use('/configuracoes', configuracaoRoutes);
app.use('/relatorios', relatorioRoutes);

app.use(tratarErros);

module.exports = app;
