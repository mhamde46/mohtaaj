// import { PrismaClient } from '@prisma/client';
// import logger from './logger.config';

// const prisma = new PrismaClient({
//   log: [
//     {
//       emit: 'event',
//       level: 'query',
//     },
//     {
//       emit: 'event',
//       level: 'error',
//     },
//     {
//       emit: 'event',
//       level: 'warn',
//     },
//   ],
// });

// prisma.$on('query', (e: { query: string; params: string; duration: number }) => {
//   logger.debug({ query: e.query, params: e.params, duration: e.duration }, 'Database query');
// });

// prisma.$on('error', (e: { target: string; message: string }) => {
//   logger.error({ target: e.target, message: e.message }, 'Database error');
// });

// prisma.$on('warn', (e: { target: string; message: string }) => {
//   logger.warn({ target: e.target, message: e.message }, 'Database warning');
// });

// export default prisma;

import { PrismaClient } from '@prisma/client';
import logger from './logger.config';

// تقدر تقلل اللوق لو تحب، بس خليه كذا مؤقتاً
const prisma = new PrismaClient({
    log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
    ],
});

prisma.$on('query', (e: { query: string; params: string; duration: number }) => {
    logger.debug(
        { query: e.query, params: e.params, duration: e.duration },
        'Database query',
    );
});

prisma.$on('error', (e: { target: string; message: string }) => {
    logger.error(
        { target: e.target, message: e.message },
        'Database error',
    );
});

prisma.$on('warn', (e: { target: string; message: string }) => {
    logger.warn(
        { target: e.target, message: e.message },
        'Database warning',
    );
});

export default prisma;
