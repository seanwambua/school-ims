import { z } from "zod";

export const itemFormSchema = z.object({
  name: z.string().min(2, {
    message: "Item name must be at least 2 characters.",
  }),
  description: z.string().optional().default(""),
  category: z.string().min(1, { message: "Please select a category." }),
  quantity: z.coerce.number().int().min(0, { message: "Quantity cannot be negative." }),
  unit: z.string().min(1, { message: "Please select a unit." }),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).default(0),
  location: z.string().optional().default(""),
  supplier: z.string().optional().default(""),
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;


export const locationFormSchema = z.object({
  name: z.string().min(1, { message: "Location name is required." }),
  description: z.string().optional().default(""),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;


export const issuedItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  quantityIssued: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const issuanceFormSchema = z.object({
  recipientType: z.string().min(1, { message: "Please select recipient type." }),
  recipientId: z.string().min(1, { message: "Please select the specific recipient." }),
  notes: z.string().optional().default(""),
  items: z.array(issuedItemSchema).min(1, { message: "Please add at least one item to issue." }),
  requisitionId: z.string().optional(), // This can be undefined if not from a requisition
});
export type IssuanceFormValues = z.infer<typeof issuanceFormSchema>;


export const purchaseOrderItemSchema = z.object({
  itemId: z.string().optional(), // Optional: used if selecting an existing inventory item
  itemName: z.string().min(1, { message: "Item name is required." }), // Always required, can be typed
  description: z.string().optional(), 
  unit: z.string().optional(), // Unit for the purchase order item
  quantity: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const purchaseOrderFormSchema = z.object({
  supplier: z.string().optional().default(""),
  notes: z.string().optional().default(""),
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
  reason: z.string().optional().default(""),
  items: z.array(requisitionItemSchema).min(1, { message: "Please add at least one item." }),
});
export type RequisitionFormValues = z.infer<typeof requisitionFormSchema>;


export const simpleNameSchema = (noun: string = "Value") => z.object({ // Provide a default for noun
  name: z.string().min(1, { message: `${noun.charAt(0).toUpperCase() + noun.slice(1)} name is required.` }),
});

export const newSupplierFormSchema = simpleNameSchema("Supplier"); // Specific schema for adding supplier
export type NewSupplierFormValues = z.infer<typeof newSupplierFormSchema>;


export const staffFormSchema = z.object({
  name: z.string().min(1, { message: "Staff name is required." }),
  role: z.string().min(1, { message: "Staff role is required." }),
});
export type StaffFormValues = z.infer<typeof staffFormSchema>;

export const gradeFormSchema = z.object({
    name: z.string().min(1, {message: "Grade/Class name is required."}),
});
export type GradeFormValues = z.infer<typeof gradeFormSchema>;

