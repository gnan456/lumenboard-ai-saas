import { z } from "zod";

export const appName = "Lumenboard";

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  organizationName: z.string().min(2).max(120),
  email: z.string().email().toLowerCase(),
  password: z.string().min(10).max(128)
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1)
});

export const projectSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional().default("")
});

export const documentSchema = z.object({
  title: z.string().min(2).max(140),
  body: z.string().min(1).max(20000)
});

export const chatSchema = z.object({
  projectId: z.string().cuid(),
  prompt: z.string().min(2).max(4000)
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type DocumentInput = z.infer<typeof documentSchema>;
export type ChatInput = z.infer<typeof chatSchema>;

export type ApiEnvelope<T> = {
  data: T;
  requestId: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  organizationId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
};
