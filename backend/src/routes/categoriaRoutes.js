const { Router } = require('express');
const categoriaController = require('../controllers/categoriaController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

router.use(autenticar);

router.get('/', categoriaController.listar);
router.post('/', categoriaController.criar);
router.put('/:id', categoriaController.atualizar);
router.delete('/:id', permitirSe('podeExcluirCadastros'), categoriaController.excluir);

module.exports = router;
