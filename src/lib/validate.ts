import { z } from "zod";

export const text = (max = 200, min = 1, name = "This field") =>
  z.string({ error: `${name} is required` }).trim().min(min, min > 1 ? `${name} must be at least ${min} characters` : `${name} is required`).max(max, `${name} is too long`);
export const optional = (max = 200) => z.string().trim().max(max, "This is too long").optional().default("");
export const email = z.string({ error: "Email is required" }).trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));

export const mobile = z
  .string({ error: "Mobile number is required" })
  .transform((v) => v.replace(/[\s\-()]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ""))
  .pipe(z.string().regex(/^([6-9]\d{9}|\+\d{8,15})$/, "Enter a valid 10-digit mobile number"));

export const password = z
  .string({ error: "Password is required" })
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number");

export const id = z.uuid("Invalid identifier");
export const optionalId = z.union([z.uuid(), z.literal(""), z.null()]).optional().transform((v) => v || null);

export const bool = z.union([z.boolean(), z.string(), z.undefined(), z.null()]).transform((v) => v === true || v === "on" || v === "true" || v === "1");

export const num = (min = 0, max = 1_000_000, name = "Value") =>
  z.union([z.number(), z.string()]).transform((v) => (v === "" ? NaN : Number(v))).pipe(z.number({ error: `${name} must be a number` }).min(min, `${name} must be at least ${min}`).max(max, `${name} is too large`));
export const int = (min = 0, max = 1_000_000, name = "Value") => num(min, max, name).pipe(z.number().int(`${name} must be a whole number`));
export const optionalNum = (min = 0, max = 1_000_000) =>
  z.union([z.number(), z.string(), z.null()]).optional().transform((v) => (v === "" || v == null ? null : Number(v))).pipe(z.number().min(min).max(max).nullable());
export const rupeesToPaise = z.union([z.number(), z.string()]).transform((v) => (v === "" ? NaN : Math.round(Number(v) * 100))).pipe(z.number({ error: "Enter an amount" }).int().min(0, "Amount cannot be negative").max(100_000_000));

/** datetime-local values are interpreted as IST. */
export const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+05:30` : v;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date and time" });
      return z.NEVER;
    }
    return d;
  });
export const requiredDate = optionalDate.refine((v): v is Date => v !== null, "Date and time is required").transform((v) => v as Date);

export const httpsUrl = z.string().trim().max(2000).refine((v) => /^https:\/\/[^\s]+$/i.test(v) && URL.canParse(v), "Enter a link starting with https://");
export const optionalUrl = z.union([z.literal(""), httpsUrl]).optional().default("");
/** Site-relative path or https link. */
export const linkOrPath = z
  .string().trim().max(2000).optional().default("")
  .refine((v) => v === "" || (/^\/(?!\/)[^\s\\]*$/.test(v)) || (/^https:\/\/[^\s]+$/i.test(v) && URL.canParse(v)), "Use a site path like /courses or an https:// link");
