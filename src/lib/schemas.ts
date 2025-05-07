import { z } from "zod";

export const itemFormSchema = z.object({
  name: z.string().min(2, {
    message: "Item name must be at least 2 characters.",
  }),
  description: z.string().optional(),
  category: z.string().min(1, { message: "Please select a category." }),
  quantity: z.coerce.number().int().min(0, { message: "Quantity cannot be negative." }),
  unit: z.string().min(1, { message: "Please select a unit." }),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }),
  location: z.string().optional(), // Store location name directly for simplicity, or ID if normalized
  supplier: z.string().optional(),
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;


export const locationFormSchema = z.object({
  name: z.string().min(1, { message: "Location name is required." }),
  description: z.string().optional(),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;


export const issuedItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantityIssued: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const issuanceFormSchema = z.object({
  recipientType: z.string().min(1, { message: "Please select recipient type." }),
  recipientId: z.string().min(1, { message: "Please select the specific recipient." }),
  notes: z.string().optional(),
  items: z.array(issuedItemSchema).min(1, { message: "Please add at least one item to issue." }),
  requisitionId: z.string().optional(),
});
export type IssuanceFormValues = z.infer<typeof issuanceFormSchema>;


export const purchaseOrderItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantity: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
  unitPrice: z.coerce.number().min(0, { message: "Price cannot be negative." }).optional(),
});

export const purchaseOrderFormSchema = z.object({
  supplier: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(purchaseOrderItemSchema).min(1, { message: "Please add at least one item to the order." }),
});
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;


export const requisitionItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantityRequested: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const requisitionFormSchema = z.object({
  requesterType: z.string().min(1, { message: "Please select requester type." }),
  requesterId: z.string().min(1, { message: "Please select the specific requester." }),
  reason: z.string().optional(),
  items: z.array(requisitionItemSchema).min(1, { message: "Please add at least one item." }),
});
export type RequisitionFormValues = z.infer<typeof requisitionFormSchema>;


export const simpleNameSchema = (noun: string) => z.object({
  name: z.string().min(1, { message: `${noun} name is required.` }),
});

export const staffFormSchema = z.object({
  name: z.string().min(1, { message: "Staff name is required." }),
  role: z.string().min(1, { message: "Staff role is required." }),
});
export type StaffFormValues = z.infer<typeof staffFormSchema>;

export const gradeFormSchema = z.object({
    name: z.string().min(1, {message: "Grade/Class name is required."}),
});
export type GradeFormValues = z.infer<typeof gradeFormSchema>;
