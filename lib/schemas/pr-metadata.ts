import { z } from 'zod'
import { PR_STATUS_MAP } from '@/lib/shared/pr-status'
import type { LatestRelease, RepositoryInfo } from '@/lib/types/github/repository'
import type { PRMetadata } from '@/types/pr/metadata'
import { countSchema } from './common'

const repoRefSchema = z.object({ url: z.string() })

const latestReleaseSchema = z.object({
  name: z.string(),
  tag: z.string(),
  url: z.string(),
  publishedAt: z.string().nullable(),
}) satisfies z.ZodType<LatestRelease>

const repositorySchema = z.object({
  fullName: z.string(),
  url: z.string(),
  stars: countSchema.nullable(),
  forks: countSchema.nullable(),
  description: z.string().nullable(),
  website: z.string().nullable(),
  topics: z.array(z.string()),
  latestRelease: latestReleaseSchema.nullable(),
}) satisfies z.ZodType<RepositoryInfo>

export const prMetadataSchema = z.object({
  number: z.int().positive(),
  title: z.string(),
  state: z.enum(PR_STATUS_MAP),
  user: z.object({
    login: z.string(),
    avatar_url: z.string(),
    html_url: z.string(),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
  mergeable: z.boolean().nullable(),
  labels: z.array(z.object({ name: z.string(), color: z.string() })),
  head: z.object({ repo: repoRefSchema }),
  base: z.object({ repo: repoRefSchema, ref: z.string() }),
  html_url: z.string(),
  repository: repositorySchema,
}) satisfies z.ZodType<PRMetadata>
