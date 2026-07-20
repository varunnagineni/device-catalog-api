import { Request, Response, NextFunction } from 'express';
import { DeviceType } from 'device-catalog-core';

const VALID_TYPES = new Set<string>(Object.values(DeviceType));

/**
 * Validates the optional `type` query parameter on GET /api/devices/search.
 * Returns HTTP 400 immediately if the value is not a valid DeviceType.
 * Passes through to the next handler when the parameter is absent or valid.
 */
export function validateTypeParam(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const { type } = req.query;

    if (type !== undefined && !VALID_TYPES.has(String(type))) {
        res.status(400).json({
            error: `Invalid type "${type}". Allowed values: ${[...VALID_TYPES].join(', ')}`,
        });
        return;
    }

    next();
}