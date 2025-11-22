import { Router } from 'express';
import gamificationRoutes from './gamification/gamification.routes';
import crmRoutes from './crm/crm.routes';

const router = Router();

// Mount admin sub-modules
router.use('/gamification', gamificationRoutes);
router.use('/crm', crmRoutes);

export default router;
