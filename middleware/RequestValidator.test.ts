import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { validateTypeParam } from '../middleware/RequestValidator';

function mockReq(query: Record<string, string> = {}): Request {
    return { query } as unknown as Request;
}

function mockRes() {
    const json   = jest.fn().mockReturnThis() as jest.Mock;
    const status = jest.fn().mockReturnValue({ json }) as jest.Mock;
    return { res: { json, status } as unknown as Response, json, status };
}

describe('RequestValidator.validateTypeParam', () => {
    let nextFn: jest.Mock;

    beforeEach(() => { nextFn = jest.fn(); });

    it('calls next() when type is absent', () => {
        const { res } = mockRes();
        validateTypeParam(mockReq(), res, nextFn as unknown as NextFunction);
        expect(nextFn).toHaveBeenCalledTimes(1);
    });

    it.each(['Pacer', 'ICD', 'Loop'])(
        'calls next() when type is valid: %s',
        (type) => {
            const { res } = mockRes();
            validateTypeParam(mockReq({ type }), res, nextFn as unknown as NextFunction);
            expect(nextFn).toHaveBeenCalledTimes(1);
        }
    );

    it('responds 400 for an invalid type value', () => {
        const { res, status } = mockRes();
        validateTypeParam(mockReq({ type: 'BadType' }), res, nextFn as unknown as NextFunction);
        expect(status).toHaveBeenCalledWith(400);
        expect(nextFn).not.toHaveBeenCalled();
    });

    it('responds 400 for a case-sensitive mismatch (lowercase pacer)', () => {
        const { res, status } = mockRes();
        validateTypeParam(mockReq({ type: 'pacer' }), res, nextFn as unknown as NextFunction);
        expect(status).toHaveBeenCalledWith(400);
    });

    it('error message includes allowed values', () => {
        const { res, status } = mockRes();
        const json = jest.fn();
        (status as jest.Mock).mockReturnValue({ json });

        validateTypeParam(mockReq({ type: 'X' }), res, nextFn as unknown as NextFunction);

        expect(JSON.stringify(json.mock.calls[0])).toMatch(/Pacer|ICD|Loop/);
    });
});

