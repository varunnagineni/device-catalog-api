import { Request, Response, NextFunction } from 'express';
import { DeviceService, DeviceFilter, DeviceType } from 'device-catalog-core';

/**
 * Handles all HTTP requests for the /api/devices and /api/scrape routes.
 * This class owns ONLY HTTP concerns — request parsing, response shaping,
 * and error forwarding to the ErrorHandler middleware.
 *
 * All business logic lives in DeviceService (device-catalog-core).
 */
export class DeviceController {
    private readonly service: DeviceService;

    constructor(service: DeviceService) {
        this.service = service;

        // Bind so Express can invoke these as plain callbacks
        this.getAll         = this.getAll.bind(this);
        this.getFiltered    = this.getFiltered.bind(this);
        this.getById        = this.getById.bind(this);
        this.scrapeOnDemand = this.scrapeOnDemand.bind(this);
    }

    /**
     * GET /api/devices
     * Returns all devices. Auto-scrapes if the database is empty.
     *
     * Response 200:
     *   { data: IDevice[], count: number }
     */
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const devices = await this.service.getAllDevices();
            res.json({ data: devices, count: devices.length });
        } catch (err) {
            next(err);
        }
    }

    /**
     * GET /api/devices/search?type=ICD&name=Azure&modelNumber=W3DR01
     * Returns filtered devices. All query parameters are optional.
     * Validated upstream by RequestValidator middleware.
     *
     * Response 200:
     *   { data: IDevice[], count: number }
     */
    async getFiltered(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { type, name, modelNumber } = req.query;

            const filter: DeviceFilter = {};
            if (type)        filter.type        = type        as DeviceType;
            if (name)        filter.name        = String(name);
            if (modelNumber) filter.modelNumber = String(modelNumber);

            const devices = await this.service.getFilteredDevices(filter);
            res.json({ data: devices, count: devices.length });
        } catch (err) {
            next(err);
        }
    }

    /**
     * GET /api/devices/:id
     * Returns a single device by numeric ID.
     *
     * Response 200: { data: IDevice }
     * Response 400: { error: string }   — non-numeric id
     * Response 404: { error: string }   — id not found (thrown by DeviceService)
     */
    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const id    = parseInt(rawId, 10);
            if (isNaN(id)) {
                res.status(400).json({ error: 'id must be a numeric value' });
                return;
            }
            const device = await this.service.getById(id);
            res.json({ data: device });
        } catch (err) {
            next(err);
        }
    }

    /**
     * POST /api/scrape
     * Forces a full scrape of the Medtronic website, upserts results to DB,
     * and returns a summary of changes.
     *
     * Response 200: { data: ScrapeSummary }
     */
    async scrapeOnDemand(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const summary = await this.service.triggerScrape();
            res.json({ data: summary });
        } catch (err) {
            next(err);
        }
    }
}

