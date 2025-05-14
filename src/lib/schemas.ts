

import { z } from "zod";
import { useInventoryStore, useSettingsStore } from "./store"; 

export const itemFormSchema = z.object({
  id: z.string().optional(), 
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
  lastUpdated: z.date().optional(), 
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const itemBatchEditFormSchema = z.object({
  updateCategory: z.boolean().optional(),
  updateUnit: z.boolean().optional(),
  updateLocation: z.boolean().optional(),
  updateSupplier: z.boolean().optional(),
  updateReorderPoint: z.boolean().optional(),

  category: z.string().optional(),
  unit: z.string().optional(),
  location: z.string().optional(),
  supplier: z.string().optional(),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).optional(),
}).refine(data => {
    const anyUpdateFieldTrue = data.updateCategory || data.updateUnit || data.updateLocation || data.updateSupplier || data.updateReorderPoint;
    const anyValueFieldProvided = !!data.category || !!data.unit || !!data.location || !!data.supplier || data.reorderPoint !== undefined;
    if (anyUpdateFieldTrue && !anyValueFieldProvided) {
        return false; // If an update checkbox is checked, at least one value field must be provided
    }
    // Check individual consistency: if updateX is true, X must have a value
    if (data.updateCategory && !data.category) return false;
    if (data.updateUnit && !data.unit) return false;
    if (data.updateLocation && !data.location) return false;
    if (data.updateSupplier && !data.supplier) return false;
    if (data.updateReorderPoint && data.reorderPoint === undefined) return false;

    return true;
}, {
    message: "If an update field is checked, its corresponding value must be provided. Also, at least one field to update must have a new value.",
    path: [], // General form error
});
export type ItemBatchEditFormValues = z.infer<typeof itemBatchEditFormSchema>;


export const locationFormSchema = z.object({
  id: z.string().optional(), 
  name: z.string().min(1, { message: "Location name is required." }),
  description: z.string().optional().default(""),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;


export const fulfilledItemSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  itemName: z.string().optional(), 
  quantityIssued: z.coerce.number().int().min(0, { message: "Quantity must be a non-negative number." }), 
  // Internal fields for form logic, not for submission to store directly
  _maxIssuable: z.number().optional(),
  _requested: z.number().optional(),
  _alreadyIssued: z.number().optional(),
  _stock: z.number().optional(),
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
  itemId: z.string().optional(), 
  itemName: z.string().min(1, { message: "Item name is required." }),
  itemDescription: z.string().optional().default(""),
  itemUnit: z.string().optional().default(""),
  quantityRequested: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
}).refine(data => {
  if (!data.itemId && !data.itemUnit) {
    // It's a new item, and no unit is provided, try to find a default or mark for user input.
    // For now, we'll allow it, but in a real app, you might want to ensure new items get units.
    // The store logic for consolidation will try to pick up an existing unit if item name matches inventory.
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
  id: z.string().optional(), 
  name: z.string().min(1, { message: "Staff name is required." }),
  role: z.string().min(1, { message: "Staff role is required." }),
  department: z.string().optional().default(""),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional().default(""),
});
export type StaffFormValues = z.infer<typeof staffFormSchema>;

export const gradeFormSchema = z.object({
    id: z.string().optional(), 
    name: z.string().min(1, {message: "Grade/Class name is required."}),
    teacherInCharge: z.string().optional().default(""),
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
  }).transform(val => val ? new Date(val).toISOString() : new Date().toISOString()), 
  notes: z.string().optional().default(""),
  requisitionRef: z.string().optional().default(""), 
});
export type FulfillmentImportRowValues = z.infer<typeof fulfillmentImportRowSchema>;


// Schema for validating a single row of imported requisition data
export const requisitionImportRowSchema = z.object({
  requesterType: z.enum(["Staff", "Grade"], {
    errorMap: () => ({ message: "Requester Type must be 'Staff' or 'Grade'." }),
  }),
  requesterNameOrId: z.string().min(1, "Requester Name/ID is required."),
  itemNameOrId: z.string().min(1, "Item Name/ID is required."),
  itemDescription: z.string().optional().default(""),
  itemUnit: z.string().optional().default(""),
  quantityRequested: z.coerce.number().int().positive("Quantity requested must be a positive integer."),
  reason: z.string().optional().default(""),
  dateRequested: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), {
    message: "Date Requested must be a valid date string (e.g., YYYY-MM-DD) or empty (defaults to today).",
  }).transform(val => val ? new Date(val).toISOString() : new Date().toISOString()),
});
export type RequisitionImportRowValues = z.infer<typeof requisitionImportRowSchema>;


// Schema for a full Fulfillment object, typically used for JSON import/export
export const fullFulfillmentItemSchema = z.object({
  itemId: z.string(),
  itemName: z.string(),
  quantityIssued: z.number().int().positive(),
});

export const fullFulfillmentSchema = z.object({
  id: z.string(),
  items: z.array(fullFulfillmentItemSchema).min(1),
  issuedTo: z.object({
    id: z.string(),
    name: z.string(),
    type: z.enum(["Staff", "Grade"]),
  }),
  dateIssued: z.string().datetime().or(z.date()), // Allow string or Date object
  issuedBy: z.string(),
  type: z.enum(["Requisition", "Impromptu"]),
  requisitionId: z.string().optional(),
  notes: z.string().optional(),
  lastUpdated: z.string().datetime().or(z.date()), // Allow string or Date object
  userId: z.string().optional(),
});
export type FullFulfillmentValues = z.infer<typeof fullFulfillmentSchema>;
