const { Router } = require('express');
const vendaController = require('../controllers/vendaController');
const cobrancaController = require('../controllers/cobrancaController');
const { autenticar } = require('../middlewares/authMiddleware');

const router = Router();

router.use(autenticar);

router.get('/', vendaController.listar);
router.get('/:id', vendaController.detalhar);
router.post('/', vendaController.registrar);
router.put('/:id', vendaController.atualizar);
router.patch('/:id/parcelas/:numero/pagar', vendaController.registrarPagamento);
router.patch('/:id/parcelas/:numero/desfazer-pagamento', vendaController.desfazerPagamento);
router.patch('/:id/parcelas/:numero/vencimento', vendaController.atualizarVencimento);
router.post('/:id/parcelas/:numero/cobrar', cobrancaController.gerar);

module.exports = router;
