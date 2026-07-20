import { DeviceService } from 'device-catalog-core';
import { DeviceController } from './controllers/DeviceController';
import { createApp }        from './app';
import { config }           from './config';

/**
 * Application bootstrap.
 *
 * 1. Instantiate DeviceService from device-catalog-core.
 *    DeviceService owns DB initialisation internally — no setup needed here.
 *    Pass `repository` option to swap the backend (SQLite → SQL Server, DynamoDB, etc.)
 *
 * 2. Inject DeviceService into DeviceController.
 *
 * 3. Build the Express app and start listening.
 */
async function bootstrap(): Promise<void> {
    const service    = new DeviceService({
        dbPath:    config.dbPath,
        scraperUrl: config.medtronicUrl,
        timeoutMs:  config.scrapeTimeout,
    });

    const controller = new DeviceController(service);
    const app        = createApp(controller);

    app.listen(config.port, () => {
        console.log(`\n[device-catalog-api] Server started`);
        console.log(`  Port    : ${config.port}`);
        console.log(`  DB path : ${config.dbPath}`);
        console.log(`  Endpoints:`);
        console.log(`    GET  http://localhost:${config.port}/health`);
        console.log(`    GET  http://localhost:${config.port}/api/devices`);
        console.log(`    GET  http://localhost:${config.port}/api/devices/search?type=ICD&name=Azure`);
        console.log(`    GET  http://localhost:${config.port}/api/devices/:id`);
        console.log(`    POST http://localhost:${config.port}/api/scrape\n`);
    });
}

bootstrap().catch(err => {
    console.error('[device-catalog-api] Fatal startup error:', err);
    process.exit(1);
});

