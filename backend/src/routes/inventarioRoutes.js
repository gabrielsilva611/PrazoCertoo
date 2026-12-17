const { Router } = require('express');
const inventarioController = require('../controllers/inventarioController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

// RF28, RN13: inventário físico — Dono sempre pode, Funcionário só se liberado.
router.use(autenticar, permitirSe('podeGerenciarEstoque'));

router.get('/', inventarioController.listar);
router.get('/:id', inventarioController.detalhar);
router.post('/', inventarioController.abrir);
router.put('/:id/itens', inventarioController.registrarItem);
router.patch('/:id/concluir', inventarioController.concluir);

module.exports = router;
