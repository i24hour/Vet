import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { addEnquiryNote, ENQUIRY_STATUSES } from "@/lib/enquiries";
import { notFoundError } from "@/lib/errors";
import { audit } from "@/lib/monitor";
import { id, text } from "@/lib/validate";

export const enquiryAdminActions: Record<string, Action> = {
  "admin.enquiry.status": action("enquiries", z.object({ id, status: z.enum(ENQUIRY_STATUSES) }), async (i, { user, ip }) => {
    const row = await db.one("update enquiries set status = $2, updated_at = now() where id = $1 returning id", [i.id, i.status]);
    if (!row) throw notFoundError("Enquiry not found.");
    await audit(user, "enquiry.status", "enquiry", i.id, { status: i.status }, ip);
    return { message: "Status updated." };
  }),
  "admin.enquiry.note": action("enquiries", z.object({ id, body: text(4000, 2, "Note") }), async (i, { user, ip }) => {
    await addEnquiryNote(user, i.id, i.body, false, ip);
    return { message: "Note added." };
  }),
  "admin.enquiry.reply": action("enquiries", z.object({ id, body: text(4000, 2, "Reply") }), async (i, { user, ip }) => {
    await addEnquiryNote(user, i.id, i.body, true, ip);
    return { message: "Reply sent." };
  }),
};
