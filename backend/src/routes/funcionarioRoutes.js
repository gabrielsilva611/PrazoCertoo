const { Router } = require('express');
const funcionarioController = require('../controllers/funcionarioController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitir } = require('../middlewares/rbacMiddleware');

const router = Router();

// Gerenciar a equipe (quem existe, o que cada um pode fazer) é exclusivo do
// Dono — não é uma área delegável como Relatórios ou Estoque.
router.use(autenticar, permitir('DONO'));

router.get('/', funcionarioController.listar);
router.post('/', funcionarioController.criar);
router.patch('/:id', funcionarioController.atualizar);

module.exports = router;
