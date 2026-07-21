import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { DeviceController } from '../controllers/DeviceController';
import { DeviceService, DeviceType, InMemoryDeviceRepository } from 'device-catalog-core';
import { IDevice } from 'device-catalog-core';

// Mock Device for testing
const MOCK_DEVICE: IDevice = {
    id:          1,
    name:        'Azure MRI SureScan',
    url:         'https://medtronic.com/azure',
    description: 'A pacemaker',
    type:        DeviceType.Pacer,
    models:      [{ modelNumber: 'W3DR01' }],
    scrapedAt:   new Date(),
};

// Mock request and response for testing

function mockReq(overrides: Partial<Request> = {}): Request {
    return { params: {}, query: {}, body: {}, ...overrides } as unknown as Request;
}

function mockRes() {
    const json   = jest.fn().mockReturnThis() as jest.Mock;
    const status = jest.fn().mockReturnValue({ json }) as jest.Mock;
    return {
        res: { json, status } as unknown as Response,
        json,
        status,
    };
}

const noopNext: NextFunction = jest.fn() as unknown as NextFunction;

// Tests 

describe('DeviceController', () => {
    let service:    DeviceService;
    let controller: DeviceController;

    beforeEach(() => {
        service    = new DeviceService({ repository: new InMemoryDeviceRepository() });
        controller = new DeviceController(service);
    });

    afterEach(() => { jest.restoreAllMocks(); });

    // GET /api/devices - get all devices (paginated)

    describe('getAll', () => {
        it('responds 200 with paginated shape using defaults (page=1, limit=20)', async () => {
            jest.spyOn(service, 'getAllDevices').mockResolvedValue([MOCK_DEVICE]);
            const { res, json } = mockRes();

            await controller.getAll(mockReq(), res, noopNext);

            expect(json).toHaveBeenCalledWith({
                data:       [MOCK_DEVICE],
                count:      1,
                total:      1,
                page:       1,
                limit:      20,
                totalPages: 1,
            });
        });

        it('returns the correct slice for an explicit page and limit', async () => {
            const devices = Array.from({ length: 5 }, (_, i) => ({ ...MOCK_DEVICE, id: i + 1 }));
            jest.spyOn(service, 'getAllDevices').mockResolvedValue(devices);
            const { res, json } = mockRes();

            await controller.getAll(
                mockReq({ query: { page: '2', limit: '2' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(json).toHaveBeenCalledWith({
                data:       [devices[2], devices[3]],
                count:      2,
                total:      5,
                page:       2,
                limit:      2,
                totalPages: 3,
            });
        });

        it('returns an empty data array when page exceeds totalPages', async () => {
            jest.spyOn(service, 'getAllDevices').mockResolvedValue([MOCK_DEVICE]);
            const { res, json } = mockRes();

            await controller.getAll(
                mockReq({ query: { page: '99', limit: '20' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(json).toHaveBeenCalledWith(
                expect.objectContaining({ data: [], count: 0, total: 1 })
            );
        });

        it('responds 400 when page is not a positive integer', async () => {
            const { res, status } = mockRes();

            await controller.getAll(
                mockReq({ query: { page: '0' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(status).toHaveBeenCalledWith(400);
        });

        it('responds 400 when page is a float', async () => {
            const { res, status } = mockRes();

            await controller.getAll(
                mockReq({ query: { page: '1.5' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(status).toHaveBeenCalledWith(400);
        });

        it('responds 400 when limit exceeds 100', async () => {
            const { res, status } = mockRes();

            await controller.getAll(
                mockReq({ query: { limit: '101' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(status).toHaveBeenCalledWith(400);
        });

        it('responds 400 when limit is zero', async () => {
            const { res, status } = mockRes();

            await controller.getAll(
                mockReq({ query: { limit: '0' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(status).toHaveBeenCalledWith(400);
        });

        it('forwards errors to next()', async () => {
            const error = new Error('DB failure');
            jest.spyOn(service, 'getAllDevices').mockRejectedValue(error);
            const { res } = mockRes();
            const next    = jest.fn() as unknown as NextFunction;

            await controller.getAll(mockReq(), res, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    // GET /api/devices/search - get filtered devices

    describe('getFiltered', () => {
        it('passes query params as DeviceFilter to service', async () => {
            const spy = jest.spyOn(service, 'getFilteredDevices').mockResolvedValue([MOCK_DEVICE]);
            const { res, json } = mockRes();

            await controller.getFiltered(
                mockReq({ query: { type: 'Pacer', name: 'Azure' } as unknown as Request['query'] }),
                res,
                noopNext
            );

            expect(spy).toHaveBeenCalledWith({ type: DeviceType.Pacer, name: 'Azure' });
            expect(json).toHaveBeenCalledWith({ data: [MOCK_DEVICE], count: 1 });
        });

        it('passes empty filter when no query params supplied', async () => {
            const spy = jest.spyOn(service, 'getFilteredDevices').mockResolvedValue([]);
            const { res } = mockRes();

            await controller.getFiltered(mockReq(), res, noopNext);

            expect(spy).toHaveBeenCalledWith({});
        });

        it('returns count 0 when no devices match', async () => {
            jest.spyOn(service, 'getFilteredDevices').mockResolvedValue([]);
            const { res, json } = mockRes();

            await controller.getFiltered(mockReq(), res, noopNext);

            expect(json).toHaveBeenCalledWith({ data: [], count: 0 });
        });
    });

    // GET /api/devices/:id - get device by id

    describe('getById', () => {
        it('responds 200 with the device when found', async () => {
            jest.spyOn(service, 'getById').mockResolvedValue(MOCK_DEVICE);
            const { res, json } = mockRes();

            await controller.getById(mockReq({ params: { id: '1' } }), res, noopNext);

            expect(json).toHaveBeenCalledWith({ data: MOCK_DEVICE });
        });

        it('responds 400 when id is not numeric', async () => {
            const { res, status } = mockRes();

            await controller.getById(mockReq({ params: { id: 'abc' } }), res, noopNext);

            expect(status).toHaveBeenCalledWith(400);
        });

        it('forwards 404 error to next() when device not found', async () => {
            const err = Object.assign(new Error('not found'), { statusCode: 404 });
            jest.spyOn(service, 'getById').mockRejectedValue(err);
            const { res } = mockRes();
            const next    = jest.fn() as unknown as NextFunction;

            await controller.getById(mockReq({ params: { id: '99' } }), res, next);

            expect(next).toHaveBeenCalledWith(err);
        });
    });

    // POST /api/scrape - scrape devices on demand

    describe('scrapeOnDemand', () => {
        it('responds 200 with ScrapeSummary', async () => {
            const summary = { inserted: 5, updated: 2, scrapedAt: new Date() };
            jest.spyOn(service, 'triggerScrape').mockResolvedValue(summary);
            const { res, json } = mockRes();

            await controller.scrapeOnDemand(mockReq(), res, noopNext);

            expect(json).toHaveBeenCalledWith({ data: summary });
        });

        it('forwards scrape errors to next()', async () => {
            jest.spyOn(service, 'triggerScrape').mockRejectedValue(new Error('Coveo down'));
            const { res } = mockRes();
            const next    = jest.fn() as unknown as NextFunction;

            await controller.scrapeOnDemand(mockReq(), res, next);

            expect(next).toHaveBeenCalled();
        });
    });
});

