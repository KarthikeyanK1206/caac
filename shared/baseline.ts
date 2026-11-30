// The baseline format (fixtures/baselines/<mode>.json), loaded by reset (FR-DM-05, FR-EV-04).
// Times are offsets from reset time and thread messages are fixture message refs, like the fixtures.
// Digests are precomputed by scripts/fixture-tools.ts (A-7) and checked by WP7's fixture-consistency test.
import { z } from 'zod';
import { AI_STATUSES, EVIDENCE_ROLES, HUMAN_STATUSES, PR_STATES, VERSION_CREATORS } from './enums.ts';
import {
  componentIdSchema,
  decisionIdSchema,
  personaIdSchema,
  prNumberSchema,
  repoPathSchema,
  sha256HexSchema,
  slackChannelIdSchema,
  taskIdSchema,
} from './ids.ts';
import { endpointMappingSchema } from './dto/mappings.ts';
import { fixtureMessageRefSchema } from './fixtures/time.ts';

const threadSubjectSchema = z.strictObject({ kind: z.literal('slack_thread'), channelId: slackChannelIdSchema, root: fixtureMessageRefSchema });

export const baselineObservationSchema = z.discriminatedUnion('kind', [
  threadSubjectSchema.extend({
    key: z.string().min(1),
    fingerprint: sha256HexSchema,
    messageDigests: z.array(z.strictObject({ message: fixtureMessageRefSchema, digest: sha256HexSchema })),
    observedAtOffsetMinutes: z.number().int(),
  }),
  z.strictObject({
    kind: z.literal('pr'),
    key: z.string().min(1),
    number: prNumberSchema,
    fingerprint: sha256HexSchema,
    prState: z.enum(PR_STATES),
    baseRef: z.string(),
    referencedThreads: z.array(z.strictObject({ channelId: slackChannelIdSchema, root: fixtureMessageRefSchema })),
    observedAtOffsetMinutes: z.number().int(),
  }),
  z.strictObject({
    kind: z.literal('component'),
    key: z.string().min(1),
    componentId: componentIdSchema,
    fingerprint: sha256HexSchema,
    observedAtOffsetMinutes: z.number().int(),
  }),
]);

export const baselineSchema = z.strictObject({
  mode: z.enum(['fixture', 'live']),
  components: z.array(
    z.strictObject({
      id: componentIdSchema,
      name: z.string().min(1),
      paths: z.array(repoPathSchema).min(1),
      endpoints: z.array(endpointMappingSchema).min(1),
      mappingVersion: z.number().int().positive(),
      verified: z.strictObject({ by: personaIdSchema, atOffsetMinutes: z.number().int() }).nullable(),
    }),
  ),
  taskComponents: z.array(z.strictObject({ taskId: taskIdSchema, componentId: componentIdSchema })),
  observations: z.array(baselineObservationSchema),
  decisions: z.array(
    z.strictObject({
      id: decisionIdSchema,
      channelId: slackChannelIdSchema,
      root: fixtureMessageRefSchema,
      versions: z
        .array(
          z.strictObject({
            versionNo: z.number().int().positive(),
            summary: z.string().min(1),
            aiStatus: z.enum(AI_STATUSES),
            evidence: z.array(z.strictObject({ message: fixtureMessageRefSchema, role: z.enum(EVIDENCE_ROLES), digest: sha256HexSchema })).min(1),
            /** The `key` of the thread observation this version was read from (A-7). */
            observationKey: z.string().min(1),
            promptVersion: z.string().min(1),
            createdBy: z.enum(VERSION_CREATORS),
            createdAtOffsetMinutes: z.number().int(),
          }),
        )
        .min(1),
      human: z
        .strictObject({
          status: z.enum(HUMAN_STATUSES),
          by: personaIdSchema,
          atOffsetMinutes: z.number().int(),
          versionNo: z.number().int().positive(),
          supersededBy: decisionIdSchema.nullable(),
        })
        .nullable(),
    }),
  ),
});
export type Baseline = z.infer<typeof baselineSchema>;
