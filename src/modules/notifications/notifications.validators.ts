import { z } from 'zod';

export const getNotificationsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    unreadOnly: z.enum(['true', 'false']).optional(),
  }),
});

export const markAsReadSchema = z.object({
  params: z.object({
    id: z.string().uuid('Notification ID must be a valid UUID'),
  }),
});

export const deleteNotificationSchema = z.object({
  params: z.object({
    id: z.string().uuid('Notification ID must be a valid UUID'),
  }),
});

export type GetNotificationsInput = z.infer<typeof getNotificationsSchema>;
export type MarkAsReadInput = z.infer<typeof markAsReadSchema>;
export type DeleteNotificationInput = z.infer<typeof deleteNotificationSchema>;
