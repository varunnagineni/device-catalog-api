import express, { Application } from 'express';
import { DeviceController } from './controllers/DeviceController';
import { createDeviceRouter } from './routes/DeviceRouter';
import { errorHandler }       from './middleware/ErrorHandler';

/**
 * Builds and returns the Express application.
 * Separated from server.ts so it can be imported in tests without
 * binding a real port.
 *
 * The DeviceController is injected so server.ts controls which
 * DeviceService implementation is wired in.
 */
export function createApp(controller: DeviceController): Application {
    const app = express();

    app.use(express.json());
    app.use(express.urlencoded({ extended: false }));

    // Health check — no auth, no DB required
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // All device-catalog routes under /api
    app.use('/api', createDeviceRouter(controller));

    // Error handler must be the LAST middleware
    app.use(errorHandler);

    return app;
}

