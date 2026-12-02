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
  viewedAt: z.number().nullable(),
  sentAt: z.number().nullable(),
});
export type SharingSwitch = z.infer<typeof sharingSwitchSchema>;

export const pendingDiagnosticSchema = z.strictObject({
  at: z.number(),
  name: z.string(),
  data: z.record(z.string(), z.unknown()),
  phone: z.string().optional(),
  version: z.string().optional(),
});
export type PendingDiagnostic = z.infer<typeof pendingDiagnosticSchema>;

export const phoneDiagnosticsSchema = z.strictObject({
  installId: z.string(),
  milestones: z.array(z.string()).default([]),
});
export type PhoneDiagnostics = z.infer<typeof phoneDiagnosticsSchema>;

export const diagnosticsSwitchSchema = sharingSwitchSchema.extend({
  installId: z.string().nullable().default(null),
  milestones: z.array(z.string()).default([]),
  pending: z.array(pendingDiagnosticSchema).default([]),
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
  termsPublished: z.boolean(),
  termsVersion: z.string(),
  diagnosticsDestination: z.string().nullable(),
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

export const sharingPreviewSchema = z.strictObject({
  diagnostics: z.strictObject({
    pending: z.array(diagnosticRecordSchema),
    sent: z.array(diagnosticRecordSchema),
  }),
  contribution: z.strictObject({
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
