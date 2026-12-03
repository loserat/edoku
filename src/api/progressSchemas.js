const { z } = require('./schemas');
const count = z.number().int().nonnegative();
const part = z.object({ total: count, done: count, missing: count, complete: z.boolean(), percent: z.number().int().min(0).max(100) });
const scope = z.object({ known: z.boolean(), missing: z.array(z.enum(['service_areas','materials_or_inventory'])), label: z.string() });
const compact = z.object({ policy: z.literal('documentation_inputs_v3'), scope, percent: z.number().int().min(0).max(100).nullable(), complete: z.boolean(),
  data: part, documents: part.extend({ pending: count }), review: z.object({ pending: count, complete: z.boolean() }), exportAffectsProgress: z.literal(false) });
const full = compact.omit({ exportAffectsProgress: true }).extend({ total: count, done: count, missing: count,
  checks: z.array(part.extend({ id: z.string(), label: z.string(), kind: z.enum(['data','documents']), applicable: z.boolean(), hint: z.string() })) });
module.exports = { compact, full };
