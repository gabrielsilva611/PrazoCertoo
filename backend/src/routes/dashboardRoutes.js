const { Router } = require('express');
const dashboardController = require('../controllers/dashboardController');
const { autenticar } = require('../middlewares/authMiddleware');
const { permitirSe } = require('../middlewares/rbacMiddleware');

const router = Router();

// RN03: dashboard gerencial — Dono sempre vê, Funcionário só se liberado.
router.use(autenticar, permitirSe('podeVerRelatorios'));

router.get('/', dashboardController.indicadores);

module.exports = router;
