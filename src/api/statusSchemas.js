const { z, id, pageQuery } = require('./schemas');
const sections = ['summary', 'issues', 'questions', 'documents', 'requirements', 'outputs'];
const issueKey = z.string().min(1).max(300).regex(/^[^\u0000-\u001f\u007f]+$/u);
const query = pageQuery.extend({
  assistantJobId: id.optional(),
  view: z.enum(['compact', 'full']).default('full'),
  section: z.enum(sections).default('summary'),
  entryId: id.optional(),
  issueKey: issueKey.optional()
}).strict().superRefine((value, ctx) => {
  if (value.entryId && (value.section !== 'requirements' || !value.assistantJobId))
    ctx.addIssue({ code: 'custom', message: 'entryId benötigt section=requirements und assistantJobId.' });
  if(value.issueKey&&(value.section!=='issues'||value.entryId))
    ctx.addIssue({code:'custom',message:'issueKey benötigt section=issues und darf nicht mit entryId kombiniert werden.'});
});
module.exports = { query, sections, issueKey };
