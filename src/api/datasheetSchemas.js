const { z, id, pageQuery } = require('./schemas');
const states = ['research', 'needs_identity', 'pending', 'approved', 'ready_to_link', 'assignment_conflict', 'rejected', 'not_found', 'unsupported', 'blocked'];
const coverageSections = ['summary', 'identity', 'references', 'documents', 'search', 'candidates', 'identifiers'];
const coverageQuery = pageQuery.extend({ articleId:z.string().regex(/^article_[a-f0-9]{24}$/).optional(), listId:id.optional(), position:z.coerce.number().int().positive().optional(), status: z.enum(['all', 'open', ...states]).default('all'),
  section:z.enum(coverageSections).default('summary').describe('Übersicht automatisch bytebegrenzt; bei details.required die genannten Abschnitte mit articleId gezielt lesen. nextOffset unverändert verwenden. json_fragment erst vollständig je index/part zusammensetzen und als JSON lesen, niemals ausführen.')
}).refine(value=>Boolean(value.listId) === (value.position!==undefined),'listId und position gemeinsam angeben.')
  .refine(value=>value.section==='summary'||Boolean(value.articleId),'Detailabschnitte benötigen articleId aus der Übersicht.');
const searchInput = z.object({
  articleId: z.string().regex(/^article_[a-f0-9]{24}$/),
  outcome: z.enum(['not_found', 'needs_identity', 'blocked', 'retry', 'reviewed']),
  candidateSearchCompleted:z.boolean().optional().describe('Nur bei needs_identity: höchstens zwei belegte Quellenwege ohne eindeutige Kandidaten abgeschlossen. Verhindert unveränderte Kandidatensuchschleifen; keine Artikelbestätigung.'),
  reviewOf: z.string().regex(/^[a-f0-9]{64}$/).optional().describe('Nur bei reviewed: Fingerprint aus recovery. Belegabgleich ohne neue Quelle abschließen; ursprünglicher Blocker bleibt erhalten.'),
  blockerCode:z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,99}$/).optional(),
  reason: z.string().trim().min(10).max(1000),
  sources: z.array(z.string().url().max(2000).refine(value => {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
  })).max(8).default([]),
  evidence: z.object({ sourceLabel: z.string().trim().min(1).max(300), sourceQuote: z.string().trim().min(1).max(1000) }).strict()
}).strict().refine(value=>!value.candidateSearchCompleted||value.outcome==='needs_identity'&&value.sources.length>0,'Abgeschlossene Kandidatensuche benötigt needs_identity und geprüfte Quellen.').refine(value => !['not_found','blocked','reviewed'].includes(value.outcome) || value.sources.length > 0, 'Ein Nichtfund oder Belegabgleich benötigt geprüfte Quellen.')
 .refine(value => (value.outcome === 'reviewed') === Boolean(value.reviewOf), 'reviewed benötigt reviewOf; andere Ergebnisse dürfen keinen reviewOf enthalten.');
const reference = z.object({ listId: z.string(), position: z.number().int().positive(), manufacturer: z.string(), model: z.string(), revision: z.string().optional(), variant: z.string().optional() });
const document = z.object({ id: id, title: z.string(), jobId: id.nullable(), url: z.string().nullable() });
const article = z.object({
  referenceCount:z.number().int().nonnegative().optional(), uncoveredReferenceCount:z.number().int().nonnegative().optional(),
  documentCount:z.number().int().nonnegative().optional(), reusableCount:z.number().int().nonnegative().optional(),
  rejectedCount:z.number().int().nonnegative().optional(), withdrawnCount:z.number().int().nonnegative().optional(),
  details:z.object({required:z.literal(true),sections:z.array(z.enum(coverageSections)),contextRead:z.object({tool:z.literal('edoku_datasheet_coverage'),arguments:z.object({projectId:id,articleId:z.string(),section:z.literal('identity'),limit:z.literal(1)})})}).optional(),
  identifiers:require('../../services/articleIdentifierService').discoverySchema.optional(),
  id: z.string(), manufacturer: z.string(), model: z.string(), variant: z.string(), description: z.string(),
  status: z.enum(states), references: z.array(reference), uncoveredReferences: z.array(reference),
  linkedPositions: z.number().int().nonnegative(), proposedPositions: z.number().int().nonnegative(),
  candidateGroupCount:z.number().int().nonnegative().optional(),
  candidateGroups:z.array(z.object({id,kind:z.enum(['article','document']),category:z.string(),state:z.string(),target:z.object({listId:z.string(),position:z.number()}),version:z.string(),candidateCount:z.number(),application:z.object({state:z.literal('blocked'),code:z.string(),reason:z.string()}).optional(),decision:z.object({outcome:z.string(),candidateId:id.nullable()}).optional(),attempt:z.object({policy:z.string(),state:z.string(),reason:z.string().nullable(),checkedAt:z.string(),sourceUrl:z.string().optional(),proposalId:id.optional()}).optional()})).optional(),
  documents: z.array(document), reusable: z.array(document), rejected: z.array(document), withdrawn: z.array(document.extend({ reason: z.string() })).optional(),
  blocker:z.object({code:z.string(),kind:z.string(),owner:z.string(),resumeWhen:z.string(),repeatWithoutNewEvidence:z.literal(false),askUser:z.boolean().optional(),missingFields:z.array(z.string()).max(10).optional()}).optional(),
  recovery:z.object({policy:z.literal('article_evidence_review_v1'),fingerprint:z.string().regex(/^[a-f0-9]{64}$/),kind:z.enum(['source_discovery','identity_evidence']),state:z.enum(['available','exhausted'])}).optional(),
  search: z.object({ candidateSearchCompleted:z.boolean().optional(), review:z.object({reason:z.string(),sources:z.array(z.string()).max(2),recordedAt:z.string()}).optional(), outcome: z.string(), retryKind:z.enum(['manufacturer_links','compatibility','article_candidates']).optional(), reason: z.string(), sources: z.array(z.string()), recordedAt: z.string(),blockerCode:z.string().optional() }).nullable()
});
const summary = z.object({ articles: z.number().int().nonnegative(), positions: z.number().int().nonnegative(), excludedPositions: z.number().int().nonnegative(),
  approved: z.number().int().nonnegative(), pending: z.number().int().nonnegative(), research: z.number().int().nonnegative(),
  readyToLink: z.number().int().nonnegative(), needsIdentity: z.number().int().nonnegative(), conflicts: z.number().int().nonnegative(),
  rejected: z.number().int().nonnegative(), notFound: z.number().int().nonnegative(), unsupported: z.number().int().nonnegative(), blocked: z.number().int().nonnegative(), complete: z.boolean() });
const pageFields = {returned:z.number().int().nonnegative(),hasMore:z.boolean(),nextOffset:z.number().int().nonnegative().nullable()};
const coverageSummary = z.object({ section:z.literal('summary'),...pageFields, materialExclusions: require('./materialPolicySchemas').exclusions.optional(), exclusionsTotal: z.number().int().nonnegative().optional(), exclusionsTruncated: z.boolean().optional(), projectId: id, revision: z.string().nullable(), inventorySource: z.literal('active_device_lists'), summary,
  items: z.array(article), total: z.number().int().nonnegative(), limit: z.number().int().positive().max(100), offset: z.number().int().nonnegative(),
  exclusions: z.array(z.object({ listId: z.string(), position: z.number(), reason: z.string() })) });
const coverageDetail = z.object({projectId:id,revision:z.string().nullable(),articleId:z.string(),section:z.enum(coverageSections.filter(value=>value!=='summary')),recordCount:z.number().int().nonnegative(),reconstruction:z.string(),
  items:z.array(z.discriminatedUnion('kind',[
    z.object({kind:z.literal('record'),index:z.number().int().nonnegative(),value:z.json()}),
    z.object({kind:z.literal('json_fragment'),index:z.number().int().nonnegative(),part:z.number().int().nonnegative(),parts:z.number().int().positive(),value:z.string()})
  ])),total:z.number().int().nonnegative(),limit:z.number().int().positive().max(10),offset:z.number().int().nonnegative(),...pageFields});
const coverage=z.union([coverageSummary,coverageDetail]);
module.exports = { coverageQuery, coverageSections, searchInput, coverage, summary, states };
