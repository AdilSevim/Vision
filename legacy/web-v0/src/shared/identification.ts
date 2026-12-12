import { z } from 'zod';

const name = z.string().trim().min(1).max(160);
const optionalName = name.nullable();

export const identifiedProductSchema = z.strictObject({
  name,
  category: optionalName,
  brand: optionalName,
  model: optionalName,
  specifications: z.record(z.string().min(1).max(60), z.string().min(1).max(160)),
  aliases: z.array(name).max(8),
  alternatives: z.array(name).max(5),
  confidence: z.number().min(0).max(1).nullable(),
});

const modelProductSchema = identifiedProductSchema.extend({
  specifications: z.array(z.strictObject({
    name: z.string().trim().min(1).max(60),
    value: name,
  })).max(12),
});

const clarification = z.string().trim().min(1).max(240).nullable();
const source = z.enum(['model', 'rules']);

export const modelIdentificationSchema = z.strictObject({
  products: z.array(modelProductSchema).max(20),
  clarification,
});

export const identificationResultSchema = z.strictObject({
  products: z.array(identifiedProductSchema).max(20),
  clarification,
  source,
});

export const modelOfferSchema = z.strictObject({
  quantity: z.number().int().min(0).max(1_000_000).nullable(),
  unitPrice: z.number().min(0).max(100_000_000).nullable(),
  currency: z.literal('TRY').nullable(),
  clarification,
});

export const offerDraftSchema = modelOfferSchema.extend({ source });

export type IdentifiedProduct = z.infer<typeof identifiedProductSchema>;
export type IdentificationResult = z.infer<typeof identificationResultSchema>;
export type OfferDraft = z.infer<typeof offerDraftSchema>;
