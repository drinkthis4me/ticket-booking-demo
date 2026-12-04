import { z } from "zod";

export interface Image {
  src: string;
  alt: string;
}

export type ImageShape = {
  src: z.ZodString;
  alt: z.ZodString;
};

export const imageSchema: z.ZodObject<ImageShape> = z.object({
  src: z.string(),
  alt: z.string(),
});
