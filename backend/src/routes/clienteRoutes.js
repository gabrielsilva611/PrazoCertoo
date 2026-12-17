const { Router } = require('express');
const clienteController = require('../controllers/clienteController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

router.use(autenticar);

router.get('/', clienteController.listar);
router.get('/:id', clienteController.detalhar);
router.post('/', clienteController.criar);
router.put('/:id', clienteController.atualizar);
// RN04: desativação é uma forma de remoção — Dono sempre pode, Funcionário só se liberado.
router.patch('/:id/desativar', permitirSe('podeExcluirCadastros'), clienteController.desativar);
// Exclusão de verdade: mesma permissão, e só depois de toda parcela quitada (checado no service).
router.delete('/:id', permitirSe('podeExcluirCadastros'), clienteController.excluir);

module.exports = router;
