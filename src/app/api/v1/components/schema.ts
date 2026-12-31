import { z } from "zod";
import { MAX_CODE_CHARS } from "@/lib/components";
import { isImageDataUrl } from "@/lib/upload";
import { ComponentKind } from "@/generated/prisma/client";

export const componentFields = {
  name: z.string().trim().min(1).max(200),
  kind: z.nativeEnum(ComponentKind).optional(),
  category: z.string().trim().max(100).optional(),
  technology: z.string().trim().max(100).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
  description: z.string().trim().max(2000).optional(),
  origin: z.string().trim().max(200).optional(),
  originUrl: z.string().trim().max(500).optional(),
  code: z.string().min(1).max(MAX_CODE_CHARS).optional(),
  language: z.string().trim().max(50).optional(),
  previewUrl: z
    .string()
    .refine((value) => isImageDataUrl(value) || /^https:\/\//.test(value), {
      message: "previewUrl deve ser um link https ou uma imagem em data URL de até 4MB.",
    })
    .optional(),
};
