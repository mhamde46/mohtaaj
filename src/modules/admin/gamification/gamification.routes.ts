import { Router } from 'express';
import { authenticate, requireAdmin } from '../../../common/middleware/auth.middleware';
import { validate } from '../../../common/middleware/validation.middleware';
import * as pointRulesController from './pointRules.controller';
import * as badgeRulesController from './badgeRules.controller';
import * as challengesController from './challenges.controller';
import {
  createPointRuleSchema,
  updatePointRuleSchema,
  createBadgeRuleSchema,
  updateBadgeRuleSchema,
  createChallengeSchema,
  updateChallengeSchema,
  cloneChallengeSchema,
} from './gamification.validators';

const router = Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// ===== POINT RULES ROUTES =====
router.post(
  '/point-rules',
  validate(createPointRuleSchema),
  pointRulesController.createPointRule
);

router.get('/point-rules', pointRulesController.getAllPointRules);

router.get('/point-rules/:id', pointRulesController.getPointRuleById);

router.patch(
  '/point-rules/:id',
  validate(updatePointRuleSchema),
  pointRulesController.updatePointRule
);

router.delete('/point-rules/:id', pointRulesController.deletePointRule);

router.patch('/point-rules/:id/toggle', pointRulesController.togglePointRule);

// ===== BADGE RULES ROUTES =====
router.post(
  '/badge-rules',
  validate(createBadgeRuleSchema),
  badgeRulesController.createBadgeRule
);

router.get('/badge-rules', badgeRulesController.getAllBadgeRules);

router.get('/badge-rules/:id', badgeRulesController.getBadgeRuleById);

router.patch(
  '/badge-rules/:id',
  validate(updateBadgeRuleSchema),
  badgeRulesController.updateBadgeRule
);

router.delete('/badge-rules/:id', badgeRulesController.deleteBadgeRule);

router.patch('/badge-rules/:id/toggle', badgeRulesController.toggleBadgeRule);

// ===== CHALLENGES ROUTES =====
router.post(
  '/challenges',
  validate(createChallengeSchema),
  challengesController.createChallenge
);

router.get('/challenges', challengesController.getAllChallenges);

router.get('/challenges/:id', challengesController.getChallengeById);

router.patch(
  '/challenges/:id',
  validate(updateChallengeSchema),
  challengesController.updateChallenge
);

router.delete('/challenges/:id', challengesController.deleteChallenge);

router.get('/challenges/:id/stats', challengesController.getChallengeStats);

router.post(
  '/challenges/:id/clone',
  validate(cloneChallengeSchema),
  challengesController.cloneChallenge
);

export default router;
