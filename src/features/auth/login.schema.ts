import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(1, "Field ini wajib diisi"),
  password: z.string().min(1, "Field ini wajib diisi"),
});

export type LoginInput = z.infer<typeof loginSchema>;
