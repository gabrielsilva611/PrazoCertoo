const { Router } = require('express');
const configuracaoController = require('../controllers/configuracaoController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

// Configurações do negócio (hoje só a cor de destaque) — Dono sempre pode,
// Funcionário só se liberado.
router.use(autenticar, permitirSe('podeGerenciarConfiguracoes'));

router.get('/', configuracaoController.obter);
router.put('/', configuracaoController.atualizar);

module.exports = router;
