import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../middleware/ErrorHandler';
import { NetworkError, ParseError, NotFoundError } from 'device-catalog-core';

function mockRes() {
    const json   = jest.fn().mockReturnThis() as jest.Mock;
    const status = jest.fn().mockReturnValue({ json }) as jest.Mock;
    return { res: { json, status } as unknown as Response, json, status };
}

const req  = {} as Request;
const next = jest.fn() as unknown as NextFunction;

describe('ErrorHandler', () => {
    beforeEach(() => { jest.clearAllMocks(); });

    it('returns 404 for NotFoundError', () => {
        const { res, status } = mockRes();
        errorHandler(new NotFoundError('device 9 not found'), req, res, next);
        expect(status).toHaveBeenCalledWith(404);
    });

    it('returns 502 for NetworkError', () => {
        const { res, status } = mockRes();
        errorHandler(new NetworkError('timeout'), req, res, next);
        expect(status).toHaveBeenCalledWith(502);
    });

    it('returns 502 for ParseError', () => {
        const { res, status } = mockRes();
        errorHandler(new ParseError('bad html'), req, res, next);
        expect(status).toHaveBeenCalledWith(502);
    });

    it('returns 500 for unknown errors', () => {
        const { res, status } = mockRes();
        errorHandler(new Error('boom'), req, res, next);
        expect(status).toHaveBeenCalledWith(500);
    });

    it('uses statusCode already attached to the error object', () => {
        const { res, status } = mockRes();
        const err = Object.assign(new Error('not found'), { statusCode: 404 });
        errorHandler(err, req, res, next);
        expect(status).toHaveBeenCalledWith(404);
    });

    it('includes detail field in 502 response for NetworkError', () => {
        const { res, status } = mockRes();
        const json = jest.fn();
        (status as jest.Mock).mockReturnValue({ json });

        errorHandler(new NetworkError('DNS failure'), req, res, next);

        const body = json.mock.calls[0][0] as Record<string, unknown>;
        expect(body).toHaveProperty('detail');
    });
});