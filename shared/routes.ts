import { z } from 'zod';
import { 
  insertProfileSchema, 
  insertProductSchema, 
  createOrderSchema,
  insertBookingSchema,
  profiles, 
  products, 
  categories, 
  orders,
  bookings
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
};

export const api = {
  profiles: {
    current: {
      method: 'GET' as const,
      path: '/api/profiles/current',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>().nullable(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/profiles',
      input: insertProfileSchema,
      responses: {
        201: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/profiles/:id/status',
      input: z.object({ status: z.enum(["pending", "approved", "rejected"]) }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/profiles',
      responses: {
        200: z.array(z.custom<typeof profiles.$inferSelect & { user: any }>()),
        403: errorSchemas.forbidden,
      },
    }
  },
  withdrawals: {
    list: {
      method: 'GET' as const,
      path: '/api/withdrawals',
      responses: {
        200: z.array(z.any()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/withdrawals',
      input: z.object({ amount: z.number() }),
      responses: {
        201: z.any(),
        400: errorSchemas.validation,
      },
    },
  },
  bookings: {
    list: {
      method: 'GET' as const,
      path: '/api/bookings',
      responses: {
        200: z.array(z.any()),
      },
    },
    availability: {
      method: 'GET' as const,
      path: '/api/bookings/availability',
      responses: {
        200: z.array(z.string()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/bookings',
      input: z.object({ date: z.string(), timeSlot: z.string() }),
      responses: {
        201: z.any(),
        400: errorSchemas.validation,
      },
    },
  },
  categories: {
    list: {
      method: 'GET' as const,
      path: '/api/categories',
      responses: {
        200: z.array(z.custom<typeof categories.$inferSelect>()),
      },
    },
  },
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products',
      input: z.object({
        categoryId: z.string().optional(),
        supplierId: z.string().optional(),
        search: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof products.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/products/:id',
      responses: {
        200: z.custom<typeof products.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products',
      input: insertProductSchema,
      responses: {
        201: z.custom<typeof products.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.forbidden,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/products/:id',
      input: insertProductSchema.partial(),
      responses: {
        200: z.custom<typeof products.$inferSelect>(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/products/:id',
      responses: {
        204: z.void(),
        403: errorSchemas.forbidden,
      },
    }
  },
  orders: {
    list: {
      method: 'GET' as const,
      path: '/api/orders',
      input: z.object({
        role: z.enum(['buyer', 'supplier', 'admin']).optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof orders.$inferSelect & { items: any[], supplier: any, buyer: any, messages: any[] }>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/orders/:id',
      responses: {
        200: z.custom<typeof orders.$inferSelect & { items: any[], supplier: any, buyer: any, messages: any[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/orders',
      input: createOrderSchema,
      responses: {
        201: z.custom<typeof orders.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/orders/:id/status',
      input: z.object({ status: z.string() }),
      responses: {
        200: z.custom<typeof orders.$inferSelect>(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    approveDesign: {
      method: 'POST' as const,
      path: '/api/orders/:id/approve-design',
      responses: {
        200: z.custom<typeof orders.$inferSelect>(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    addMessage: {
      method: 'POST' as const,
      path: '/api/orders/:id/messages',
      input: z.object({
        content: z.string(),
        attachments: z.array(z.string()).optional(),
      }),
      responses: {
        201: z.any(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    getStats: {
      method: 'GET' as const,
      path: '/api/supplier/stats',
      responses: {
        200: z.object({
          totalRevenue: z.number(),
          ordersCount: z.number(),
          pendingOrdersCount: z.number(),
          dailyStats: z.array(z.object({
            date: z.string(),
            count: z.number(),
          })),
          recentActivity: z.array(z.object({
            id: z.number(),
            type: z.enum(['message', 'status_change']),
            content: z.string(),
            orderId: z.number(),
            createdAt: z.string(),
          })),
        }),
        403: errorSchemas.forbidden,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
