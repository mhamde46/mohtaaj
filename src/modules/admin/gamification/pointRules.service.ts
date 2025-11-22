import prisma from '../../../config/database.config';
import { NotFoundError } from '../../../common/types/error.types';

export interface IPointRuleResponse {
  id: string;
  name: string;
  eventType: string;
  points: number;
  description: string | null;
  maxPerDay: number | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Create a new point rule
 */
export const createPointRule = async (data: {
  name: string;
  eventType: string;
  points: number;
  description?: string;
  maxPerDay?: number;
}): Promise<IPointRuleResponse> => {
  return await prisma.pointRule.create({
    data: {
      name: data.name,
      eventType: data.eventType,
      points: data.points,
      description: data.description || null,
      maxPerDay: data.maxPerDay || null,
      active: true,
    },
  });
};

/**
 * Get all point rules
 */
export const getAllPointRules = async (filters?: {
  active?: boolean;
  eventType?: string;
}): Promise<IPointRuleResponse[]> => {
  return await prisma.pointRule.findMany({
    where: {
      ...(filters?.active !== undefined && { active: filters.active }),
      ...(filters?.eventType && { eventType: filters.eventType }),
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
};

/**
 * Get point rule by ID
 */
export const getPointRuleById = async (
  ruleId: string
): Promise<IPointRuleResponse> => {
  const rule = await prisma.pointRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Point rule not found');
  }

  return rule;
};

/**
 * Update a point rule
 */
export const updatePointRule = async (
  ruleId: string,
  data: {
    name?: string;
    eventType?: string;
    points?: number;
    description?: string;
    maxPerDay?: number;
    active?: boolean;
  }
): Promise<IPointRuleResponse> => {
  const rule = await prisma.pointRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Point rule not found');
  }

  return await prisma.pointRule.update({
    where: { id: ruleId },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.eventType && { eventType: data.eventType }),
      ...(data.points !== undefined && { points: data.points }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.maxPerDay !== undefined && { maxPerDay: data.maxPerDay }),
      ...(data.active !== undefined && { active: data.active }),
    },
  });
};

/**
 * Delete a point rule
 */
export const deletePointRule = async (ruleId: string): Promise<void> => {
  const rule = await prisma.pointRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Point rule not found');
  }

  await prisma.pointRule.delete({
    where: { id: ruleId },
  });
};

/**
 * Toggle point rule active status
 */
export const togglePointRule = async (
  ruleId: string
): Promise<IPointRuleResponse> => {
  const rule = await prisma.pointRule.findUnique({
    where: { id: ruleId },
  });

  if (!rule) {
    throw new NotFoundError('Point rule not found');
  }

  return await prisma.pointRule.update({
    where: { id: ruleId },
    data: {
      active: !rule.active,
    },
  });
};
