import prisma from '../../../config/database.config';
import { NotFoundError } from '../../../common/types/error.types';
import { BadgeType } from '@prisma/client';

export interface IBadgeRuleResponse {
  id: string;
  badgeId: string;
  badge: {
    id: string;
    name: string;
    description: string | null;
    iconUrl: string | null;
  };
  type: BadgeType;
  criteria: any;
  pointCost: number | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Create a new badge rule
 */
export const createBadgeRule = async (data: {
  badgeId: string;
  type: BadgeType;
  criteria: any;
  pointCost?: number;
}): Promise<IBadgeRuleResponse> => {
  // Check if badge exists
  const badge = await prisma.badge.findUnique({
    where: { id: data.badgeId },
  });

  if (!badge) {
    throw new NotFoundError('Badge not found');
  }

  // Check if rule already exists for this badge
  const existingRule = await prisma.badgeRule.findUnique({
    where: { badgeId: data.badgeId },
  });

  if (existingRule) {
    throw new Error('Badge rule already exists for this badge');
  }

  return await prisma.badgeRule.create({
    data: {
      badgeId: data.badgeId,
      type: data.type,
      criteria: data.criteria,
      pointCost: data.pointCost || null,
      active: true,
    },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
        },
      },
    },
  });
};

/**
 * Get all badge rules
 */
export const getAllBadgeRules = async (filters?: {
  active?: boolean;
  type?: BadgeType;
}): Promise<IBadgeRuleResponse[]> => {
  return await prisma.badgeRule.findMany({
    where: {
      ...(filters?.active !== undefined && { active: filters.active }),
      ...(filters?.type && { type: filters.type }),
    },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
};

/**
 * Get badge rule by ID
 */
export const getBadgeRuleById = async (
  ruleId: string
): Promise<IBadgeRuleResponse> => {
  const rule = await prisma.badgeRule.findUnique({
    where: { id: ruleId },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
        },
      },
    },
  });

  if (!rule) {
    throw new NotFoundError('Badge rule not found');
  }

  return rule;
};

/**
 * Update a badge rule
 */
export const updateBadgeRule = async (
  ruleId: string,
  data: {
    type?: BadgeType;
    criteria?: any;
    pointCost?: number;
    active?: boolean;
  }
): Promise<IBadgeRuleResponse> => {
  const rule = await prisma.badgeRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Badge rule not found');
  }

  return await prisma.badgeRule.update({
    where: { id: ruleId },
    data: {
      ...(data.type && { type: data.type }),
      ...(data.criteria !== undefined && { criteria: data.criteria }),
      ...(data.pointCost !== undefined && { pointCost: data.pointCost }),
      ...(data.active !== undefined && { active: data.active }),
    },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
        },
      },
    },
  });
};

/**
 * Delete a badge rule
 */
export const deleteBadgeRule = async (ruleId: string): Promise<void> => {
  const rule = await prisma.badgeRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Badge rule not found');
  }

  await prisma.badgeRule.delete({
    where: { id: ruleId },
  });
};

/**
 * Toggle badge rule active status
 */
export const toggleBadgeRule = async (
  ruleId: string
): Promise<IBadgeRuleResponse> => {
  const rule = await prisma.badgeRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Badge rule not found');
  }

  return await prisma.badgeRule.update({
    where: { id: ruleId },
    data: {
      active: !rule.active,
    },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
        },
      },
    },
  });
};
