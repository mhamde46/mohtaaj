import { z } from 'zod';

// ===== USER MANAGEMENT VALIDATORS =====

export const getUsersSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    role: z.enum(['user', 'admin']).optional(),
    isVerified: z.string().transform((val) => val === 'true').optional(),
    search: z.string().optional(),
    city: z.string().optional(),
    sortBy: z.enum(['createdAt', 'lastActive', 'reputationScore']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  }).optional(),
});

export const suspendUserSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
  body: z.object({
    reason: z.string().min(10, 'Reason must be at least 10 characters'),
    duration: z.number().int().positive().optional(), // Duration in days, null for permanent
  }),
});

export const unsuspendUserSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
});

export const updateUserRoleSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
  body: z.object({
    role: z.enum(['user', 'admin']),
  }),
});

export const deleteUserSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
});

// ===== CONTENT MODERATION VALIDATORS =====

export const getFlaggedItemsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    status: z.enum(['pending', 'active', 'closed',]).optional(),
  }).optional(),
});

export const approveItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid(),
  }),
  body: z.object({
    notes: z.string().optional(),
  }).optional(),
});

export const removeItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid(),
  }),
  body: z.object({
    reason: z.string().min(10, 'Reason must be at least 10 characters'),
    notifyOwner: z.boolean().optional(),
  }),
});

// ===== REPORTS MANAGEMENT VALIDATORS =====

export const getReportsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    targetType: z.enum(['item', 'user', 'message']).optional(),
    resolved: z.string().transform((val) => val === 'true').optional(),
  }).optional(),
});

export const resolveReportSchema = z.object({
  params: z.object({
    reportId: z.string().uuid(),
  }),
  body: z.object({
    adminNotes: z.string().optional(),
    action: z.enum(['approved', 'removed', 'warned', 'no_action']),
  }),
});

export const rejectReportSchema = z.object({
  params: z.object({
    reportId: z.string().uuid(),
  }),
  body: z.object({
    adminNotes: z.string().optional(),
  }).optional(),
});

// ===== ANALYTICS VALIDATORS =====

export const getAnalyticsSchema = z.object({
  query: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    metric: z.enum(['users', 'items', 'offers', 'points', 'all']).optional(),
  }).optional(),
});

export const exportDataSchema = z.object({
  body: z.object({
    type: z.enum(['users', 'items', 'transactions', 'reports']),
    format: z.enum(['csv', 'json']),
    filters: z.record(z.any()).optional(),
  }),
});
