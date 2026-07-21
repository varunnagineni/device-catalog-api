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
     * GET /api/devices?page=1&limit=20
     * Returns a paginated list of all devices. Auto-scrapes if the database is empty.
     * - page  (optional, default 1)  — 1-based page index
     * - limit (optional, default 20) — items per page, max 100
     *
     * Response 200:
     *   { data: IDevice[], count: number, total: number, page: number, limit: number, totalPages: number }
     * Response 400:
     *   { error: string } — invalid page or limit value
     */
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const rawPage  = req.query.page  !== undefined ? Number(req.query.page)  : 1;
            const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 20;

            if (!Number.isInteger(rawPage) || rawPage < 1) {
                res.status(400).json({ error: 'page must be a positive integer' });
                return;
            }
            if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
                res.status(400).json({ error: 'limit must be an integer between 1 and 100' });
                return;
            }

            const allDevices = await this.service.getAllDevices();
            const total      = allDevices.length;
            const totalPages = Math.ceil(total / rawLimit);
            const start      = (rawPage - 1) * rawLimit;
            const data       = allDevices.slice(start, start + rawLimit);

            res.json({
                data,
                count:      data.length,
                total,
                page:       rawPage,
                limit:      rawLimit,
                totalPages,
            });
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

