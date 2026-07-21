import { Router } from 'express';
import { DeviceController } from '../controllers/DeviceController';
import { validateTypeParam } from '../middleware/RequestValidator';

/**
 * Builds the /api router wiring HTTP verbs + paths to DeviceController
 * methods. Registered under `/api` in app.ts, so the routes below are
 * reachable at:
 *
 *   GET  /api/devices?page=1&limit=20
 *   GET  /api/devices/search?type=ICD&name=Azure&modelNumber=W3DR01
 *   GET  /api/devices/:id
 *   POST /api/scrape
 */
export function createDeviceRouter(controller: DeviceController): Router {
    const router = Router();

    router.get('/devices/search', validateTypeParam, controller.getFiltered);
    router.get('/devices/:id', controller.getById);
    router.get('/devices', controller.getAll);
    router.post('/scrape', controller.scrapeOnDemand);

    return router;
}
