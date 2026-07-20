/**
 * All runtime configuration in one place.
 * Override any value via environment variables before starting the server.
 *
 * DB_BACKEND controls which IDeviceRepository DeviceService uses:
 *   sqlite   — default, persists to a local .db file
 *   inmemory — no file, useful for ephemeral demo runs
 */
export const config = {
    port:          parseInt(process.env.PORT            ?? '3001', 10),
    dbPath:        process.env.DB_PATH                  ?? './data/devices.db',
    medtronicUrl:  process.env.MEDTRONIC_URL            ??
        'https://www.medtronic.com/en-us/healthcare-professionals/products/cardiac-rhythm.html',
    scrapeTimeout: parseInt(process.env.SCRAPE_TIMEOUT_MS ?? '30000', 10),
} as const;

