import express from 'express';
import { connectDB, disconnectDB } from './config/db.js';
import { apiRouter } from './router/index.router.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok'});
});

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

async function start(): Promise<void> {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      console.log(`\n${signal} received, shutting down`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    });
  }
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export { app };
