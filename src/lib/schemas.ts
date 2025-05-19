
import { z } from "zod";

export const itemFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, {
    message: "Item name must be at least 2 characters.",
  }),
  description: z.string().optional().default(""),
  quantity: z.coerce.number().int().min(0, { message: "Quantity cannot be negative." }),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).optional().default(0),
  
  categoryId: z.string().min(1, { message: "Please select a category." }),
  unitId: z.string().min(1, { message: "Please select a unit." }),
  locationId: z.string().optional(), // Location is linked by ID, name resolution happens API side or form side
  supplierId: z.string().optional(),
  
  // These are for display/selection in form, not directly part of Item model
  location: z.string().optional(), // still used if location is selected by name and resolved in API
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const itemBatchEditFormSchema = z.object({
  updateCategory: z.boolean().optional(),
  updateUnit: z.boolean().optional(),
  updateLocation: z.boolean().optional(),
  updateSupplier: z.boolean().optional(),
  updateReorderPoint: z.boolean().optional(),

  categoryId: z.string().optional(),
  unitId: z.string().optional(),
  locationId: z.string().optional(), // Or location name, if API handles resolution
  supplierId: z.string().optional(),
  reorderPoint: z.coerce.number().int().min(0, { message: "Reorder point cannot be negative." }).optional(),
}).refine(data => {
    const anyUpdateFieldTrue = data.updateCategory || data.updateUnit || data.updateLocation || data.updateSupplier || data.updateReorderPoint;
    const anyValueFieldProvided = !!data.categoryId || !!data.unitId || !!data.locationId || !!data.supplierId || data.reorderPoint !== undefined;
    if (anyUpdateFieldTrue && !anyValueFieldProvided) {
        return false;
    }
    if (data.updateCategory && !data.categoryId) return false;
    if (data.updateUnit && !data.unitId) return false;
    if (data.updateLocation && !data.locationId) return false; // Assuming ID is submitted
    if (data.updateSupplier && !data.supplierId) return false;
    if (data.updateReorderPoint && data.reorderPoint === undefined) return false;

    return true;
}, {
    message: "If an update field is checked, its corresponding value must be provided. Also, at least one field to update must have a new value.",
    path: [],
});
export type ItemBatchEditFormValues = z.infer<typeof itemBatchEditFormSchema>;


export const locationFormSchema = z.object({
  id: z.string().optional(), 
  name: z.string().min(1, { message: "Location name is required." }),
  description: z.string().optional().default(""),
});
export type LocationFormValues = z.infer<typeof locationFormSchema>;


export const fulfilledItemSchema = z.object({
  inventoryItemId: z.string().min(1, { message: "Please select an item from inventory." }), // Changed from itemId to inventoryItemId
  itemName: z.string(), // Will be populated from selected inventory item
  quantityIssued: z.coerce.number().int().min(0, { message: "Quantity must be a non-negative number." }), 
  _maxIssuable: z.number().optional(),
  _requested: z.number().optional(),
  _alreadyIssued: z.number().optional(),
  _stock: z.number().optional(),
});

export const fulfillmentFormSchema = z.object({
  recipientType: z.enum(["Staff", "Grade"], { errorMap: () => ({ message: "Recipient Type must be 'Staff' or 'Grade'." })}),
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
  inventoryItemId: z.string().optional(), // Link to existing inventory item if applicable
  itemName: z.string().min(1, { message: "Item name is required." }), // Name of the item being ordered
  description: z.string().optional(), 
  unit: z.string().optional(), // Unit for this order item (e.g., Box, Pcs)
  quantity: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const purchaseOrderFormSchema = z.object({
  supplierId: z.string().optional(), // Changed from supplier (string) to supplierId
  notes: z.string().optional().default(""),
  items: z.array(purchaseOrderItemSchema).min(1, { message: "Please add at least one item to the order." }),
});
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;


export const requisitionItemSchema = z.object({
  inventoryItemId: z.string().optional(), // If item exists in inventory
  itemName: z.string().min(1, { message: "Item name is required." }), // Can be a new item name
  itemDescription: z.string().optional().default(""),
  itemUnit: z.string().optional().default(""), // Unit for the requested item
  quantityRequested: z.coerce.number().int().min(1, { message: "Quantity must be at least 1." }),
});

export const requisitionFormSchema = z.object({
  requesterType: z.enum(["Staff", "Grade"], { errorMap: () => ({ message: "Requester Type must be 'Staff' or 'Grade'." })}),
  requesterId: z.string().min(1, { message: "Please select the specific requester." }),
  reason: z.string().optional().default(""),
  items: z.array(requisitionItemSchema).min(1, { message: "Please add at least one item." }),
});
export type RequisitionFormValues = z.infer<typeof requisitionFormSchema>;


export const simpleNameSchema = (noun: string = "Value") => z.object({
  name: z.string().min(1, { message: `${noun.charAt(0).toUpperCase() + noun.slice(1)} name is required.` }),
});
export type SimpleNameFormValues = z.infer<ReturnType<typeof simpleNameSchema>>;

export const categoryFormSchema = simpleNameSchema("Category");
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
export const unitFormSchema = simpleNameSchema("Unit");
export type UnitFormValues = z.infer<typeof unitFormSchema>;
export const supplierFormSchema = simpleNameSchema("Supplier");
export type SupplierFormValues = z.infer<typeof supplierFormSchema>;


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
  inventoryItemId: z.string(), // Changed from itemId to inventoryItemId
  itemName: z.string(),
  quantityIssued: z.number().int().positive(),
});

export const fullFulfillmentSchema = z.object({
  id: z.string(),
  items: z.array(fullFulfillmentItemSchema).min(1),
  issuedTo: z.object({ // This might need to align with the polymorphic relation
    id: z.string(),
    name: z.string(),
    type: z.enum(["Staff", "Grade"]),
  }),
  issuedToType: z.enum(["Staff", "Grade"]),
  issuedToStaffId: z.string().optional().nullable(),
  issuedToGradeId: z.string().optional().nullable(),
  issuedById: z.string(), // Assuming issuedBy is always a staff member

  dateIssued: z.string().datetime().or(z.date()),
  issuedBy: z.string(), // Kept for simplicity, but in a real app, this would be issuedById
  type: z.enum(["Requisition", "Impromptu"]),
  requisitionId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  lastUpdated: z.string().datetime().or(z.date()),
  userId: z.string().optional().nullable(),
});
export type FullFulfillmentValues = z.infer<typeof fullFulfillmentSchema>;


    