import type { Action } from "./define";
import { courseActions } from "./admin/courses";
import { contentActions } from "./admin/content";
import { studentAdminActions } from "./admin/students";
import { enquiryAdminActions } from "./admin/enquiries";
import { paymentAdminActions } from "./admin/payments";
import { testAdminActions } from "./admin/tests";
import { liveAdminActions } from "./admin/live";
import { marketingActions } from "./admin/marketing";
import { opsActions } from "./admin/ops";

export const adminActions: Record<string, Action> = {
  ...courseActions,
  ...contentActions,
  ...studentAdminActions,
  ...enquiryAdminActions,
  ...paymentAdminActions,
  ...testAdminActions,
  ...liveAdminActions,
  ...marketingActions,
  ...opsActions,
};
