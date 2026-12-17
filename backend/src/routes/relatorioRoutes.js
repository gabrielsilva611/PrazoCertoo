const { Router } = require('express');
const relatorioController = require('../controllers/relatorioController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

// Relatórios são visão gerencial, igual o dashboard — Dono sempre vê,
// Funcionário só se liberado.
router.use(autenticar, permitirSe('podeVerRelatorios'));

router.get('/vendas', relatorioController.vendas);
router.get('/inadimplencia', relatorioController.inadimplencia);
router.get('/estoque', relatorioController.estoque);

module.exports = router;
