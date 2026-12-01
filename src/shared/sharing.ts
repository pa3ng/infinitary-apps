import { z } from "zod";

/**
 * Sharing is gone: nothing leaves this computer for the app's author.
 * These shapes stay only so the `inf:settings:sharing:*` requests and the
 * `inf:sharing` push keep their place in the contract (major 16), which a
 * paired phone or another computer still speaks. The core answers every
 * request with `INERT_SHARING_VIEW` / `INERT_SHARING_PREVIEW`: all off,
 * nothing recorded.
 */

/** The `ios_*` event a phone may still hand over; the computer accepts and drops it. */
export const phoneDiagnosticSchema = z.strictObject({
  name: z.enum([
    "ios_launch",
    "ios_opened",
    "ios_ftue_joined",
    "ios_ftue_first_message",
    "ios_message_sent",
    "ios_card_answered",
  ]),
  data: z.strictObject({ device: z.enum(["iphone", "ipad"]) }),
  version: z
    .string()
    .regex(/^\d{1,6}\.\d{1,6}\.\d{1,6}(?:-[0-9A-Za-z.-]{1,40})?(?:\+[0-9A-Za-z.-]{1,40})?$/),
  at: z.number().int().nonnegative(),
});

export const sharingChannelSchema = z.enum(["diagnostics", "contribution"]);
export type SharingChannel = z.infer<typeof sharingChannelSchema>;

export const sharingSwitchSchema = z.strictObject({
  enabled: z.boolean(),
  /** When the person was first shown what this channel sends; null = never, so nothing sent. */
  viewedAt: z.number().nullable(),
  sentAt: z.number().nullable(),
});
export type SharingSwitch = z.infer<typeof sharingSwitchSchema>;

/**
 * One event recorded and not yet accepted by the endpoint: its declared
 * name and data (`src/shared/diagnostics.ts`). Kept on the row so a send
 * that failed, or one waiting for the person to be told, survives a
 * relaunch; the body is built from it at send time. Loose on purpose - an
 * entry the policy no longer allows is dropped unsent, never a row that
 * fails to parse.
 */
export const pendingDiagnosticSchema = z.strictObject({
  at: z.number(),
  name: z.string(),
  data: z.record(z.string(), z.unknown()),
  /** The paired phone a phone event came from: its install ID is that phone's own. */
  phone: z.string().optional(),
  /** The phone's own app version, which a phone event carries in place of this app's. */
  version: z.string().optional(),
});
export type PendingDiagnostic = z.infer<typeof pendingDiagnosticSchema>;

/** One paired phone's install ID and the first-run steps it has reached. */
export const phoneDiagnosticsSchema = z.strictObject({
  installId: z.string(),
  milestones: z.array(z.string()).default([]),
});
export type PhoneDiagnostics = z.infer<typeof phoneDiagnosticsSchema>;

/**
 * Diagnostics' row: the switch, plus the anonymous install ID (a random
 * UUID; null while the switch is off - turning it back on mints a new one)
 * and what the install has recorded. The new keys default, so a row
 * written before them still parses.
 */
export const diagnosticsSwitchSchema = sharingSwitchSchema.extend({
  installId: z.string().nullable().default(null),
  /** The first-run milestones this install has reached, each sent once at most. */
  milestones: z.array(z.string()).default([]),
  /** Recorded events not yet accepted by the endpoint, oldest first. */
  pending: z.array(pendingDiagnosticSchema).default([]),
  /**
   * Each paired phone that handed an event while Diagnostics was on, by its
   * device id: the phone's own install ID and first-run steps. Dropped with
   * the switch, and when the phone leaves the list (docs/sharing.md, "A
   * phone's events").
   */
  phones: z.record(z.string(), phoneDiagnosticsSchema).default({}),
});
export type DiagnosticsSwitch = z.infer<typeof diagnosticsSwitchSchema>;

export const sharingAskAnswerSchema = z.enum(["contribute", "not-now"]);
export type SharingAskAnswer = z.infer<typeof sharingAskAnswerSchema>;

export const sharingAskSchema = z.strictObject({
  askedAt: z.number().nullable(),
  answeredAt: z.number().nullable(),
  answer: sharingAskAnswerSchema.nullable(),
});
export type SharingAsk = z.infer<typeof sharingAskSchema>;

export const sharingSchema = z.strictObject({
  diagnostics: diagnosticsSwitchSchema,
  contribution: sharingSwitchSchema,
  ask: sharingAskSchema,
});
export type Sharing = z.infer<typeof sharingSchema>;

/** The row plus what the window needs to render it honestly. */
export const sharingViewSchema = sharingSchema.extend({
  /** False hides the contribution switch and refuses to turn it on. */
  termsPublished: z.boolean(),
  termsVersion: z.string(),
  /**
   * The host diagnostics go to, for the person to read; null when this
   * build has no destination at all (a source or dev build), in which case
   * the switch is a preference for a build that has one and nothing sends.
   */
  diagnosticsDestination: z.string().nullable(),
  /** The local model was enabled and the ask has not been answered yet. */
  askPending: z.boolean(),
});
export type SharingView = z.infer<typeof sharingViewSchema>;

/** One event exactly as its request body reads on the wire. */
export const diagnosticRecordSchema = z.strictObject({
  at: z.number(),
  name: z.string(),
  body: z.record(z.string(), z.unknown()),
});
export type DiagnosticRecord = z.infer<typeof diagnosticRecordSchema>;

/**
 * What would leave, and what did: the payload viewer's value. Pending is
 * every recorded event the endpoint has not accepted yet, as the body it
 * will go as (empty while the switch is off: nothing is recorded then);
 * sent is the most recent history, so a record is inspectable after the
 * fact as the terms promise.
 */
export const sharingPreviewSchema = z.strictObject({
  diagnostics: z.strictObject({
    pending: z.array(diagnosticRecordSchema),
    sent: z.array(diagnosticRecordSchema),
  }),
  contribution: z.strictObject({
    /** The newest pending decision records, redacted; `pendingCount` is the whole backlog. */
    pending: z.array(z.record(z.string(), z.unknown())),
    pendingCount: z.number(),
  }),
});
export type SharingPreview = z.infer<typeof sharingPreviewSchema>;

export const INERT_SHARING_VIEW: SharingView = {
  diagnostics: {
    enabled: false,
    viewedAt: null,
    sentAt: null,
    installId: null,
    milestones: [],
    pending: [],
    phones: {},
  },
  contribution: { enabled: false, viewedAt: null, sentAt: null },
  ask: { askedAt: null, answeredAt: null, answer: null },
  termsPublished: false,
  termsVersion: "unpublished",
  diagnosticsDestination: null,
  askPending: false,
};

export const INERT_SHARING_PREVIEW: SharingPreview = {
  diagnostics: { pending: [], sent: [] },
  contribution: { pending: [], pendingCount: 0 },
};
