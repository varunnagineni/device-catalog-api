import { Request, Response, NextFunction } from 'express';
import { NetworkError, ParseError, NotFoundError } from 'device-catalog-core';

/**
 * Express error-handling middleware.
 * Must be registered LAST in app.ts (after all routes).
 *
 * Maps typed errors from device-catalog-core to HTTP status codes:
 *   NotFoundError → 404
 *   NetworkError  → 502  (upstream Medtronic website unreachable)
 *   ParseError    → 502  (Medtronic page structure changed)
 *   err.statusCode set → uses that value (e.g. 404 from DeviceService.getById)
 *   anything else → 500
 */
export function errorHandler(
    err:  Error & { statusCode?: number },
    req:  Request,
    res:  Response,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    next: NextFunction
): void {
    if (err.statusCode) {
        res.status(err.statusCode).json({ error: err.message });
        return;
    }

    if (err instanceof NotFoundError) {
        res.status(404).json({ error: err.message });
        return;
    }

    if (err instanceof NetworkError) {
        res.status(502).json({
            error:  'Failed to reach the Medtronic website. Please try again later.',
            detail: err.message,
        });
        return;
    }

    if (err instanceof ParseError) {
        res.status(502).json({
            error:  'Failed to parse the Medtronic page. The page structure may have changed.',
            detail: err.message,
        });
        return;
    }

    console.error('[ErrorHandler] Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
}