import { z } from "zod";

/**
 * Import Zod from here, not from "zod". "jitless" stops Zod from testing
 * whether it may use eval(): our Content-Security-Policy forbids eval, so
 * that test would be reported as a policy violation on every page with a form.
 */
z.config({ jitless: true });

export { z };
