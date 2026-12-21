import { z } from "zod";

// Validasi sisi klien untuk Manajemen User. Backend tetap sumber kebenaran (422 dipetakan ke field).
export const PASSWORD_MIN = 8;

const name = z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long");
const email = z.email("Invalid email format").max(255, "Email is too long");
// string bebas: daftar role diambil dari GET /roles (backend yang menolak role tak dikenal)
const role = z.string().min(1, "Select a role");
const password = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
  .max(255, "Password is too long");

const confirmMatches = (v: { password: string; password_confirmation: string }) =>
  v.password === v.password_confirmation;
const confirmIssue = { message: "Password confirmation does not match", path: ["password_confirmation"] };

export const userCreateSchema = z
  .object({ name, email, password, password_confirmation: z.string(), role })
  .refine(confirmMatches, confirmIssue);

export const userUpdateSchema = z.object({ name, email, role });

export const passwordSchema = z
  .object({ password, password_confirmation: z.string() })
  .refine(confirmMatches, confirmIssue);

export type UserCreateForm = z.infer<typeof userCreateSchema>;
export type UserUpdateForm = z.infer<typeof userUpdateSchema>;
export type PasswordForm = z.infer<typeof passwordSchema>;

export const ownPasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required"),
    password,
    password_confirmation: z.string(),
  })
  .refine(confirmMatches, confirmIssue)
  .refine((v) => v.password !== v.current_password, {
    message: "New password must be different from the current password",
    path: ["password"],
  });

export type OwnPasswordForm = z.infer<typeof ownPasswordSchema>;
