// Vercel BotID: invisible human check on the sign-in routes (canon-form-guard-standard; lib/formGuard.ts runs checkBotId()).
import { initBotId } from 'botid/client/core';

initBotId({
  protect: [
    { path: '/api/auth/send-code', method: 'POST' },
    { path: '/api/auth/register', method: 'POST' },
    { path: '/api/auth/resend-code', method: 'POST' },
  ],
});
