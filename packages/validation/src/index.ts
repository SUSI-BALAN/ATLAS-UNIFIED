import { z } from 'zod';
import { approvedRepositoryUrl, safeSegment } from '@atlas-unified/security';
export const themeSchema = z.enum(['dark', 'light']);
export const vaultInputSchema = z.object({title:z.string().trim().min(1).max(120), description:z.string().trim().max(2000)}).strict();
export const vaultIdSchema = z.string().uuid();
export const repositorySchema = z.object({
  schemaVersion: z.literal(1), provider: z.enum(['github', 'gitlab', 'codeberg']),
  host: z.string(), externalId: z.string().max(200).nullable(),
  namespace: z.string().refine(v => v.split('/').every(safeSegment)), name: z.string().refine(safeSegment),
  canonicalUrl: z.string().refine(approvedRepositoryUrl),
  cloneUrl: z.string().refine(approvedRepositoryUrl).nullable()
}).strict().superRefine((v, ctx) => {
  const expectedHost = {github:'github.com',gitlab:'gitlab.com',codeberg:'codeberg.org'}[v.provider];
  const expectedUrl = `https://${expectedHost}/${v.namespace}/${v.name}`;
  if (v.host !== expectedHost || v.canonicalUrl !== expectedUrl || (v.cloneUrl !== null && v.cloneUrl !== expectedUrl && v.cloneUrl !== `${expectedUrl}.git`)) {
    ctx.addIssue({code:'custom',message:'Repository provenance mismatch'});
  }
});
