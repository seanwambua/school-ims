
import { z } from "zod";
import { useInventoryStore } from "./store"; // Import for potential refine logic if needed, though use with caution in schemas

export const itemFormSchema = z.object({
  id: z.string().optional(), // Optional for new items, required for updates
  name: z.string().min(2, {
    message: "Item name must be at least 2 characters.",
  }),
  description: z.string().optional().default(""),
  category: z.string().min(1, { message: "Please select a category." }),
  quantity: z.coerce.number().int().min(0, { message: "Quantity cannot be negative." }),
  unit: z.string().min(1, { message: "Please select a unit." }),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).optional().default(0),
  location: z.string().optional().default(""),
  supplier: z.string().optional().default(""),
  lastUpdated: z.date().optional(), // Optional as it's set by the store
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const itemBatchEditFormSchema = z.object({
  // These booleans indicate which fields the user intends to update
  updateCategory: z.boolean().optional(),
  updateUnit: z.boolean().optional(),
  updateLocation: z.boolean().optional(),
  updateSupplier: z.boolean().optional(),
  updateReorderPoint: z.boolean().optional(),

  // These are the actual values for the fields, only considered if the corresponding 'updateX' is true
  category: z.string().optional(),
  unit: z.string().optional(),
  location: z.string().optional(),
  supplier: z.string().optional(),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).optional(),
});
export type ItemBatchEditFormValues = z.infer<typeof itemBatchEditFormSchema>;


export const locationFormSchema = z.object({
  id: z.string().optional(), // Optional for new locations
  name: z.string().min(1, { message: "Location name is required." }),
  description: z.string().optional().default(""),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;


export const fulfilledItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  itemName: z.string().optional(), // Added for form state consistency, not strictly for validation if ID is key
  quantityIssued: z.coerce.number().int().min(0, { message: "Quantity must be a non-negative number." }), // Allow 0 initially
});

export const fulfillmentFormSchema = z.object({
  recipientType: z.string().min(1, { message: "Please select recipient type." }),
  recipientId: z.string().min(1, { message: "Please select the specific recipient." }),
  notes: z.string().optional().default(""),
  items: z.array(fulfilledItemSchema).min(1, { message: "Please add at least one item to fulfill." })
    .refine(items => items.some(item => item.quantityIssued > 0), {
        message: "At least one item must have a quantity greater than 0 to fulfill.",
        path: ["items"] 
    }),
  requisitionId: z.string().optional(),
});
export type FulfillmentFormValues = z.infer<typeof fulfillmentFormSchema>;


export const purchaseOrderItemSchema = z.object({
  itemId: z.string().optional(), 
  itemName: z.string().min(1, { message: "Item name is required." }),
  description: z.string().optional(), 
  unit: z.string().optional(), 
  quantity: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const purchaseOrderFormSchema = z.object({
  supplier: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  items: z.array(purchaseOrderItemSchema).min(1, { message: "Please add at least one item to the order." }),
});
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;


export const requisitionItemSchema = z.object({
  itemId: z.string().optional(), // If not present, it's a new item
  itemName: z.string().min(1, { message: "Item name is required." }),
  itemDescription: z.string().optional(),
  itemUnit: z.string().optional(),
  quantityRequested: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
}).refine(data => {
  if (!data.itemId && !data.itemUnit) {
    // console.warn("New item requested without specifying a unit:", data.itemName);
  }
  return true;
});

export const requisitionFormSchema = z.object({
  requesterType: z.string().min(1, { message: "Please select requester type." }),
  requesterId: z.string().min(1, { message: "Please select the specific requester." }),
  reason: z.string().optional().default(""),
  items: z.array(requisitionItemSchema).min(1, { message: "Please add at least one item." }),
});
export type RequisitionFormValues = z.infer<typeof requisitionFormSchema>;


export const simpleNameSchema = (noun: string = "Value") => z.object({
  name: z.string().min(1, { message: `${noun.charAt(0).toUpperCase() + noun.slice(1)} name is required.` }),
});

export const newSupplierFormSchema = simpleNameSchema("Supplier");
export type NewSupplierFormValues = z.infer<typeof newSupplierFormSchema>;


export const staffFormSchema = z.object({
  id: z.string().optional(), // Optional for new staff
  name: z.string().min(1, { message: "Staff name is required." }),
  role: z.string().min(1, { message: "Staff role is required." }),
});
export type StaffFormValues = z.infer<typeof staffFormSchema>;

export const gradeFormSchema = z.object({
    id: z.string().optional(), // Optional for new grades
    name: z.string().min(1, {message: "Grade/Class name is required."}),
});
export type GradeFormValues = z.infer<typeof gradeFormSchema>;


// Schema for validating a single row of imported fulfillment data
export const fulfillmentImportRowSchema = z.object({
  itemNameOrId: z.string().min(1, "Item Name/ID is required."),
  quantityIssued: z.coerce.number().int().positive("Quantity issued must be a positive integer."),
  recipientType: z.enum(["Staff", "Grade"], {
    errorMap: () => ({ message: "Recipient Type must be 'Staff' or 'Grade'." }),
  }),
  recipientNameOrId: z.string().min(1, "Recipient Name/ID is required."),
  dateIssued: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), {
    message: "Date Issued must be a valid date string (e.g., YYYY-MM-DD) or empty (defaults to today).",
  }).transform(val => val ? new Date(val) : new Date()), 
  notes: z.string().optional(),
  requisitionRef: z.string().optional(), 
});
export type FulfillmentImportRowValues = z.infer<typeof fulfillmentImportRowSchema>;

