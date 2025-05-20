
'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useInventoryStore, useSettingsStore, useUIDialogStore } from '@/lib/store';
import type { ItemFormValues } from '@/lib/schemas';
import { itemFormSchema } from '@/lib/schemas';
import * as Papa from 'papaparse';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup } from '@/components/ui/select';
import { AlertCircle, CheckCircle, HelpCircle, AlertTriangle, Copy } from 'lucide-react';
import { cn, getDisplayValue, prepareValueForStorage, prepareOptionalValueForStorage } from '@/lib/utils';
import type { Item as AppItemType, StorageLocation, Category as CategoryType, Unit as UnitType, Supplier as SupplierType } from '@/lib/types';

interface InventoryImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedItem = Partial<ItemFormValues> & {
  _originalRow?: any;
  _importErrors?: string[];
  _rowIndex?: number;
  _isPotentialDuplicate?: boolean;
  _existingDuplicateDetails?: { id: string; name: string; description?: string | null };
  _duplicateResolutionAction?: 'import_as_new' | 'map_to_existing' | 'skip_import' | null;
  _selectedExistingItemId?: string | null;
};


const DEFAULT_HEADER_MAPPING_SUGGESTIONS: Record<string, keyof ItemFormValues> = {
  'Name': 'name',
  'Item Name': 'name',
  'Product Name': 'name',
  'Category': 'categoryId',
  'Type': 'categoryId',
  'Quantity': 'quantity',
  'Qty': 'quantity',
  'Stock': 'quantity',
  'Current Stock': 'quantity',
  'Items In Stock': 'quantity',
  'Unit': 'unitId',
  'Measurement': 'unitId',
  'Reorder Point': 'reorderPoint',
  'Min Stock': 'reorderPoint',
  'Restock Number': 'reorderPoint',
  'Minimum Stock Level': 'reorderPoint',
  'Description': 'description',
  'Item Description': 'description',
  'Details': 'description',
  'Location': 'locationId',
  'Storage Location': 'locationId',
  'Supplier': 'supplierId',
  'Vendor': 'supplierId',
};

const MAPPABLE_APP_FIELDS: Array<{ key: keyof ItemFormValues; label: string; required: boolean; description?: string }> = [
    { key: 'name', label: 'Item Name', required: true, description: "The primary name of the inventory item." },
    { key: 'description', label: 'Item Description', required: false, description: "Optional: A brief description of the item." },
    { key: 'categoryId', label: 'Category', required: true, description: "The category the item belongs to (e.g., Stationery, Electronics). This should be the Category Name from your CSV." },
    { key: 'quantity', label: 'Quantity (Items In Stock)', required: true, description: "The current stock quantity (must be a whole number)." },
    { key: 'unitId', label: 'Unit', required: true, description: "The unit of measurement (e.g., pcs, box, kg). This should be the Unit Name from your CSV." },
    { key: 'reorderPoint', label: 'Reorder Point (Restock Number)', required: false, description: "Optional: Minimum stock level before reordering. Defaults to 0." },
    { key: 'locationId', label: 'Location', required: false, description: "Optional: The storage location name. If new, it will be created." },
    { key: 'supplierId', label: 'Supplier', required: false, description: "Optional: The supplier name. If new, it will be created." },
];


export function InventoryImportDialog({ isOpen, onClose }: InventoryImportDialogProps) {
  const { toast } = useToast();
  const {
    addItem: addItemToStore,
    items: storeExistingItems,
    updateItem,
    addLocation: addLocationToStore,
    locations: storeLocations,
    fetchLocations,
    isLoading: isLoadingInventory,
    error: inventoryError,
  } = useInventoryStore();

  const {
    categories: storeCategories,
    units: storeUnits,
    suppliers: storeSuppliers,
    addCategory: addCategoryToStore,
    addUnit: addUnitToStore,
    addSupplier: addSupplierToStore,
    fetchCategories, fetchUnits, fetchSuppliers,
    isLoading: isLoadingSettings,
    error: settingsError,
  } = useSettingsStore();

  const uiStore = useUIDialogStore();
  
  const componentCategories = React.useMemo(() => storeCategories || [], [storeCategories]);
  const componentUnits = React.useMemo(() => storeUnits || [], [storeUnits]);
  const componentSuppliers = React.useMemo(() => storeSuppliers || [], [storeSuppliers]);
  const componentLocations = React.useMemo(() => storeLocations || [], [storeLocations]);
  const existingItems = React.useMemo(() => storeExistingItems || [], [storeExistingItems]);


  const [file, setFile] = React.useState<File | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [rawParsedRows, setRawParsedRows] = React.useState<any[]>([]);
  const [fileHeaders, setFileHeaders] = React.useState<string[]>([]);

  const initialUserColumnMappings = MAPPABLE_APP_FIELDS.reduce((acc, field) => {
    acc[field.key] = null;
    return acc;
  }, {} as Record<keyof ItemFormValues, string | null>);

  const [userColumnMappings, setUserColumnMappings] = React.useState<Record<keyof ItemFormValues, string | null>>(initialUserColumnMappings);

  const [isMappingStep, setIsMappingStep] = React.useState(false);
  const [isPreviewStep, setIsPreviewStep] = React.useState(false);
  const [previewData, setPreviewData] = React.useState<ParsedItem[]>([]);

  const [internalIsLoading, setInternalIsLoading] = React.useState(false); // Renamed internal loading state
  const [mappingErrors, setMappingErrors] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (isOpen) {
      fetchCategories();
      fetchUnits();
      fetchSuppliers();
      fetchLocations();
    }
  }, [isOpen, fetchCategories, fetchUnits, fetchSuppliers, fetchLocations]);

  React.useEffect(() => {
    // Sync internal loading state with global UI store state for inventory import
    uiStore.setIsInventoryImportProcessing(internalIsLoading);
  }, [internalIsLoading, uiStore]);


  const resetState = () => {
    setFile(null); setFileName(null); setRawParsedRows([]); setFileHeaders([]);
    setUserColumnMappings(initialUserColumnMappings);
    setIsMappingStep(false); setIsPreviewStep(false); setPreviewData([]);
    setInternalIsLoading(false); setMappingErrors([]);
  };

  const onCloseDialog = () => { resetState(); onClose(); };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    resetState();
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      if (!selectedFile.name.endsWith('.csv')) {
        toast({ title: "Unsupported File Type", description: "Please upload a CSV file.", variant: "destructive" });
        setFile(null); setFileName(null); event.target.value = ''; return;
      }
      setFile(selectedFile); setFileName(selectedFile.name); parseFile(selectedFile);
    }
  };

  const parseFile = (selectedFile: File) => {
    setInternalIsLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const fileContent = e.target?.result as string;
        if (!fileContent) throw new Error("Could not read file content.");

        const result = Papa.parse(fileContent, { header: true, skipEmptyLines: true, dynamicTyping: false });
        if (result.errors.length > 0) throw new Error(`CSV Parsing Error: ${result.errors[0].message}`);

        const data = result.data;
        const headersFromFile = result.meta.fields || [];
        if (headersFromFile.filter(h => h && h.trim() !== "").length === 0 && data.length > 0) {
            throw new Error("Uploaded CSV file appears to be missing a header row or all headers are empty.");
        }

        setRawParsedRows(data);
        setFileHeaders(headersFromFile.filter(h => h && h.trim() !== ""));

        const newMappings = { ...initialUserColumnMappings };
        MAPPABLE_APP_FIELDS.forEach(appField => {
            const foundHeader = headersFromFile.find(hFileHeader =>
                hFileHeader && hFileHeader.trim() !== "" &&
                (DEFAULT_HEADER_MAPPING_SUGGESTIONS[hFileHeader.trim()] === appField.key ||
                hFileHeader.trim().toLowerCase() === appField.label.toLowerCase() ||
                hFileHeader.trim().toLowerCase() === appField.key.toLowerCase())
            );
            if (foundHeader) newMappings[appField.key] = foundHeader;
        });
        setUserColumnMappings(newMappings);
        setIsMappingStep(true);
      } catch (error) {
        toast({ title: "Error Parsing File", description: (error as Error).message, variant: "destructive" });
      } finally {
        setInternalIsLoading(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  const getItemIdentifier = (name?: string | null, description?: string | null) => {
    return `${(name || '').trim().toLowerCase()}|||${(description || '').trim().toLowerCase()}`;
  };


  const handleConfirmMapping = () => {
    const currentMappingErrors: string[] = [];
    MAPPABLE_APP_FIELDS.forEach(appField => {
      if (appField.required && !userColumnMappings[appField.key]) {
        currentMappingErrors.push(`Application field "${appField.label}" is required but not mapped.`);
      }
    });

    if (currentMappingErrors.length > 0) {
      setMappingErrors(currentMappingErrors);
      toast({title: "Mapping Incomplete", description: "Please map all required fields.", variant: "destructive"});
      return;
    }
    setMappingErrors([]);

    const currentStoreItemIdentifiers = new Map(existingItems.map(item => [getItemIdentifier(getDisplayValue(item.name), getDisplayValue(item.description)), item]));

    const dataForPreview: ParsedItem[] = rawParsedRows.map((row, rowIndex) => {
      const mappedRow: ParsedItem = { _originalRow: row, _importErrors: [], _rowIndex: rowIndex, _duplicateResolutionAction: null, _selectedExistingItemId: null };
      MAPPABLE_APP_FIELDS.forEach(appField => {
        const fileHeader = userColumnMappings[appField.key];
        let value: any = (fileHeader && row && typeof row === 'object' && Object.prototype.hasOwnProperty.call(row, fileHeader)) ? row[fileHeader] : undefined;

        if (appField.key === 'quantity' || appField.key === 'reorderPoint') {
          const numValue = Number(value);
          if ((value === null || value === undefined || String(value).trim() === "") && appField.key === 'reorderPoint') {
              value = 0; 
          } else if (isNaN(numValue) || numValue < 0) {
            mappedRow._importErrors?.push(`${appField.label} ('${value}') must be a non-negative number.`);
            value = 0; 
          } else {
            value = Math.floor(numValue);
          }
        } else if (value === null || value === undefined) {
          value = ""; 
        } else {
          value = String(value).trim();
        }
        (mappedRow as any)[appField.key] = value;
        
        if (appField.required && String(value).trim() === "") {
             mappedRow._importErrors?.push(`Value for required field "${appField.label}" is missing or empty.`);
        }
      });

      if (getDisplayValue(mappedRow.name)) { 
        const itemIdentifier = getItemIdentifier(getDisplayValue(mappedRow.name), getDisplayValue(mappedRow.description));
        const existingDup = currentStoreItemIdentifiers.get(itemIdentifier);
        if (existingDup) {
            mappedRow._isPotentialDuplicate = true;
            mappedRow._existingDuplicateDetails = { id: existingDup.id, name: getDisplayValue(existingDup.name), description: getDisplayValue(existingDup.description) };
            if (!mappedRow._importErrors?.some(e => e.startsWith("Potential duplicate"))) {
                mappedRow._importErrors?.push(`Potential duplicate of '${getDisplayValue(existingDup.name)}'. Choose an action.`);
            }
        }
      }
      return mappedRow;
    });

    setPreviewData(dataForPreview);
    setIsMappingStep(false);
    setIsPreviewStep(true);
  };

  const handleDuplicateResolutionChange = (rowIndex: number, action: ParsedItem['_duplicateResolutionAction'], selectedId?: string | null) => {
    setPreviewData(prev => prev.map((item, idx) => {
        if (idx === rowIndex) {
            const updatedItem = { ...item, _duplicateResolutionAction: action };
            if (action === 'map_to_existing') {
                updatedItem._selectedExistingItemId = selectedId || null;
            } else {
                updatedItem._selectedExistingItemId = null;
            }
            updatedItem._importErrors = (updatedItem._importErrors || []).filter(e => !e.startsWith("Potential duplicate") && !e.startsWith("Please resolve"));
            if (action === 'map_to_existing' && !selectedId) {
                 updatedItem._importErrors?.push("Please select an existing item to map to.");
            } else if (!action && item._isPotentialDuplicate) {
                 updatedItem._importErrors?.push(`Potential duplicate of '${getDisplayValue(item._existingDuplicateDetails?.name) || 'item'}'. Choose an action.`);
            }
            return updatedItem;
        }
        return item;
    }));
  };

  const handleImportConfirm = async () => {
    if (previewData.length === 0) {
      toast({ title: "No Data to Import", description: "No data available in preview.", variant: "destructive" });
      return;
    }

    const unresolvedDuplicates = previewData.filter(item => item._isPotentialDuplicate && !item._duplicateResolutionAction);
    if (unresolvedDuplicates.length > 0) {
        toast({ title: "Unresolved Duplicates", description: `Please resolve ${unresolvedDuplicates.length} potential duplicate(s) before importing.`, variant: "destructive", duration: 7000 });
        setPreviewData(prev => prev.map(item => {
            if (item._isPotentialDuplicate && !item._duplicateResolutionAction && !(item._importErrors || []).some(e => e.includes("Choose an action"))) {
                return { ...item, _importErrors: [...(item._importErrors || []), "Please resolve potential duplicate."] };
            }
            return item;
        }));
        return;
    }

    setInternalIsLoading(true);
    let successCount = 0;
    let errorCount = 0;
    let skippedCount = 0;
    const newlyAddedThisBatchIdentifiers: string[] = [];
    const finalDataForImportProcessing = [...previewData]; 

    for (let index = 0; index < finalDataForImportProcessing.length; index++) {
      const itemData = finalDataForImportProcessing[index];
      let currentItemErrors: string[] = [...(itemData._importErrors || [])].filter(err => !err.startsWith("Potential duplicate") && !err.startsWith("Please resolve"));

      const itemToValidate: Partial<ItemFormValues> = { ...itemData };
      delete itemToValidate._originalRow; delete itemToValidate._importErrors; delete itemToValidate._rowIndex;
      delete itemToValidate._isPotentialDuplicate; delete itemToValidate._existingDuplicateDetails;
      delete itemToValidate._duplicateResolutionAction; delete itemToValidate._selectedExistingItemId;

      if (itemData._isPotentialDuplicate) {
        if (itemData._duplicateResolutionAction === 'skip_import') {
          skippedCount++;
          continue;
        }
        if (itemData._duplicateResolutionAction === 'map_to_existing') {
          if (!itemData._selectedExistingItemId) {
            currentItemErrors.push("No existing item selected for mapping.");
            errorCount++;
            finalDataForImportProcessing[index]._importErrors = currentItemErrors;
            continue;
          }
          const existingItemToUpdate = existingItems.find(i => i.id === itemData._selectedExistingItemId);
          if (!existingItemToUpdate) {
            currentItemErrors.push(`Selected existing item (ID: ${itemData._selectedExistingItemId}) not found.`);
            errorCount++;
            finalDataForImportProcessing[index]._importErrors = currentItemErrors;
            continue;
          }
          const quantityToAdd = Number(itemData.quantity);
          if (isNaN(quantityToAdd) || quantityToAdd < 0) {
            currentItemErrors.push("Quantity to add must be a non-negative number for mapping.");
          } else {
             try {
                const updateSuccess = await updateItem(existingItemToUpdate.id, { quantity: existingItemToUpdate.quantity + quantityToAdd });
                if(updateSuccess) successCount++; else {
                    currentItemErrors.push(`API error updating item "${getDisplayValue(existingItemToUpdate.name)}": ${inventoryError || "Store update failed."}`);
                }
             } catch (e: any) {
                currentItemErrors.push(`Failed to update item "${getDisplayValue(existingItemToUpdate.name)}": ${e.message}`);
             }
          }
          if (currentItemErrors.length > 0) { errorCount++; finalDataForImportProcessing[index]._importErrors = currentItemErrors; }
          continue;
        }
      }

      if (itemToValidate.reorderPoint === undefined || itemToValidate.reorderPoint === null || String(itemToValidate.reorderPoint).trim() === "") {
        itemToValidate.reorderPoint = 0;
      }
      
      let categoryIdToSave: string | undefined | null = null;
      if (itemData.categoryId) {
        const catNameFromCSV = String(itemData.categoryId);
        let category = componentCategories.find(c => getDisplayValue(c.name).toLowerCase() === catNameFromCSV.toLowerCase());
        if (!category) {
            const catResult = await addCategoryToStore({ name: catNameFromCSV });
            if (catResult) category = catResult; else {
                 currentItemErrors.push(`Failed to find or create category: "${catNameFromCSV}". Error: ${settingsError || 'Unknown error'}`);
            }
        }
        categoryIdToSave = category?.id;
      }
      if (!categoryIdToSave && MAPPABLE_APP_FIELDS.find(f => f.key === 'categoryId')?.required) {
         currentItemErrors.push(`Category is required for item "${getDisplayValue(itemData.name)}".`);
      }

      let unitIdToSave: string | undefined | null = null;
      if (itemData.unitId) {
        const unitNameFromCSV = String(itemData.unitId);
        let unit = componentUnits.find(u => getDisplayValue(u.name).toLowerCase() === unitNameFromCSV.toLowerCase());
        if (!unit) {
            const unitResult = await addUnitToStore({ name: unitNameFromCSV });
            if (unitResult) unit = unitResult; else {
                currentItemErrors.push(`Failed to find or create unit: "${unitNameFromCSV}". Error: ${settingsError || 'Unknown error'}`);
            }
        }
        unitIdToSave = unit?.id;
      }
      if (!unitIdToSave && MAPPABLE_APP_FIELDS.find(f => f.key === 'unitId')?.required) {
         currentItemErrors.push(`Unit is required for item "${getDisplayValue(itemData.name)}".`);
      }

      let supplierIdToSave: string | undefined | null = null;
      if (itemData.supplierId) {
        const supplierNameFromCSV = String(itemData.supplierId);
        let supplier = componentSuppliers.find(s => getDisplayValue(s.name).toLowerCase() === supplierNameFromCSV.toLowerCase());
        if (!supplier) {
            const supResult = await addSupplierToStore({ name: supplierNameFromCSV });
            if (supResult) supplier = supResult; else {
                 currentItemErrors.push(`Failed to find or create supplier: "${supplierNameFromCSV}". Error: ${settingsError || 'Unknown error'}`);
            }
        }
        supplierIdToSave = supplier?.id;
      }

      let locationIdToSave: string | undefined | null = null;
      if (itemData.locationId) {
        const locNameFromCSV = String(itemData.locationId);
        let location = componentLocations.find(l => getDisplayValue(l.name).toLowerCase() === locNameFromCSV.toLowerCase());
        if (!location) {
            const locResult = await addLocationToStore({ name: locNameFromCSV, description: `Imported with item: ${getDisplayValue(itemData.name)}` });
            if (locResult) location = locResult; else {
                 currentItemErrors.push(`Failed to find or create location: "${locNameFromCSV}". Error: ${inventoryError || 'Unknown error'}`);
            }
        }
        locationIdToSave = location?.id;
      }

      const finalItemPayload: ItemFormValues = {
        ...itemToValidate,
        name: itemToValidate.name!,
        categoryId: categoryIdToSave!, 
        unitId: unitIdToSave!,       
        supplierId: supplierIdToSave || null,
        locationId: locationIdToSave || null,
      };

      const validation = itemFormSchema.safeParse(finalItemPayload);
      if (!validation.success) {
        validation.error.errors.forEach(err => currentItemErrors.push(`${err.path.join('.') || 'Item'}: ${err.message}`));
      }

      if (currentItemErrors.length > 0 && !(itemData._isPotentialDuplicate && itemData._duplicateResolutionAction === 'skip_import')) {
        errorCount++;
        finalDataForImportProcessing[index]._importErrors = currentItemErrors;
        continue;
      }

      const validatedData = validation.data as ItemFormValues;
      const itemIdentifier = getItemIdentifier(validatedData.name, validatedData.description);

      if ( !(itemData._isPotentialDuplicate && itemData._duplicateResolutionAction === 'import_as_new')) {
        if (existingItems.some(existing => getItemIdentifier(getDisplayValue(existing.name), getDisplayValue(existing.description)) === itemIdentifier)) {
            if(!finalDataForImportProcessing[index]._importErrors?.some(e => e.includes("already exists in store"))) {
                finalDataForImportProcessing[index]._importErrors = [...(finalDataForImportProcessing[index]._importErrors || []), `Item "${validatedData.name}" with description "${validatedData.description || ''}" already exists in store.`];
            }
            skippedCount++;
            continue;
        }
      }
       if (newlyAddedThisBatchIdentifiers.includes(itemIdentifier)) {
         if(!finalDataForImportProcessing[index]._importErrors?.some(e => e.includes("duplicated in this import file"))) {
            finalDataForImportProcessing[index]._importErrors = [...(finalDataForImportProcessing[index]._importErrors || []), `Item "${validatedData.name}" with description "${validatedData.description || ''}" is duplicated in this import file.`];
         }
        skippedCount++;
        continue;
      }

      try {
        const newItem = await addItemToStore(validatedData);
        if (newItem) {
            successCount++;
            newlyAddedThisBatchIdentifiers.push(itemIdentifier);
            finalDataForImportProcessing[index]._importErrors = []; 
        } else {
             errorCount++;
             currentItemErrors.push(`Failed to add item "${validatedData.name}" to store: ${inventoryError || "Unknown store error"}`);
             finalDataForImportProcessing[index]._importErrors = currentItemErrors;
        }
      } catch (e: any) {
        errorCount++;
        currentItemErrors.push(`Failed to add item "${validatedData.name}" to store: ${e.message}`);
        finalDataForImportProcessing[index]._importErrors = currentItemErrors;
      }
    }

    setPreviewData(finalDataForImportProcessing); 
    setInternalIsLoading(false);

    if (successCount > 0) {
      toast({ title: "Import Processed", description: `${successCount} item(s) processed successfully (added or updated).` });
    }
    if (skippedCount > 0) {
        toast({ title: "Items Skipped", description: `${skippedCount} item(s) were skipped (duplicates or user choice).`, variant: "default", duration: 7000 });
    }
    if (errorCount > 0) {
      toast({ title: "Import Errors", description: `${errorCount} item(s) had errors and were not processed. Check table for details.`, variant: "destructive", duration: 10000 });
    }

    const remainingUnresolvedDuplicates = finalDataForImportProcessing.filter(item => item._isPotentialDuplicate && !item._duplicateResolutionAction).length;
    if (successCount > 0 && errorCount === 0 && skippedCount === 0 && remainingUnresolvedDuplicates === 0) {
      onCloseDialog();
    } else if (successCount === 0 && errorCount === 0 && skippedCount === 0 && previewData.length > 0 && remainingUnresolvedDuplicates === 0){
      toast({ title: "No Items Imported", description: "No items were imported. Please check your file and mappings.", variant: "destructive" });
    } else if (previewData.length === 0) {
       toast({ title: "No Data", description: "The file had no data rows to import after headers.", variant: "destructive" });
    }
  };

  const allRequiredFieldsMapped = React.useMemo(() => 
    MAPPABLE_APP_FIELDS.every(appField => !appField.required || !!userColumnMappings[appField.key]), 
  [userColumnMappings]);
  const allDuplicatesResolved = React.useMemo(() => previewData.every(item => !item._isPotentialDuplicate || !!item._duplicateResolutionAction), [previewData]);

  const handleCopyErrors = () => {
    const errorMessages = previewData
      .filter(item => item._importErrors && item._importErrors.length > 0)
      .map(item => `Row ${(item._rowIndex ?? 0) + 2} (${getDisplayValue(item.name) || 'Unknown Item'}): ${item._importErrors!.join(', ')}`)
      .join('\n');

    if (!errorMessages) {
      toast({ title: "No Errors to Copy", description: "There are no error messages in the preview." });
      return;
    }

    navigator.clipboard.writeText(errorMessages)
      .then(() => {
        toast({ title: "Errors Copied", description: "Import error details copied to clipboard." });
      })
      .catch(err => {
        console.error("Failed to copy errors:", err);
        toast({ title: "Copy Failed", description: "Could not copy error details.", variant: "destructive" });
      });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {if(!open) onCloseDialog()}}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-7xl xl:max-w-[90vw] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Inventory Data</DialogTitle>
          <DialogDescription>
            Upload a CSV file. Map columns, resolve potential duplicates, review, and confirm.
          </DialogDescription>
        </DialogHeader>

        {!isMappingStep && !isPreviewStep && (
            <div className="grid gap-4 py-4">
            <Label htmlFor="inventory-file-upload">Upload CSV File</Label>
            <Input id="inventory-file-upload" type="file" accept=".csv" onChange={handleFileChange} disabled={internalIsLoading} />
            {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
            </div>
        )}
        
        {internalIsLoading && <div className="flex justify-center items-center py-10 flex-grow min-h-0"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing, please wait...</p></div>}

        {isMappingStep && !internalIsLoading && fileHeaders.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-4 py-4">
            <h3 className="text-lg font-semibold">Map Your File Columns</h3>
            <p className="text-sm text-muted-foreground">
              Match CSV columns to application fields. Required fields are marked with *.
            </p>
            {mappingErrors.length > 0 && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm space-y-1">
                    {mappingErrors.map((err, i) => <p key={i}><AlertCircle className="inline h-4 w-4 mr-1" />{err}</p>)}
                </div>
            )}
            <ScrollArea className="flex-grow pr-2 min-h-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                {MAPPABLE_APP_FIELDS.map(appField => (
                    <div key={appField.key} className="space-y-1.5">
                    <Label htmlFor={`map-${appField.key}`}>
                        {appField.label} {appField.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={userColumnMappings[appField.key] || ""} onValueChange={(value) => setUserColumnMappings(prev => ({ ...prev, [appField.key]: value === "NONE_MAPPABLE_FIELD" ? null : value }))}>
                        <SelectTrigger id={`map-${appField.key}`}><SelectValue placeholder="Select column from your file" /></SelectTrigger>
                        <SelectContent><SelectItem value="NONE_MAPPABLE_FIELD" className="italic text-muted-foreground">-- Do Not Map --</SelectItem>{fileHeaders.map(header => (<SelectItem key={header} value={header}>{header}</SelectItem>))}</SelectContent>
                    </Select>
                    {appField.description && <p className="text-xs text-muted-foreground">{appField.description}</p>}
                    </div>
                ))}
                </div>
            </ScrollArea>
            <div className="pt-4 flex justify-end flex-shrink-0">
                <Button onClick={handleConfirmMapping} disabled={!allRequiredFieldsMapped || internalIsLoading}>Confirm Mappings &amp; Preview</Button>
            </div>
          </div>
        )}

        {isPreviewStep && !internalIsLoading && previewData.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-2 py-4">
            <h3 className="text-lg font-semibold">Reconciliation Preview</h3>
            <p className="text-sm text-muted-foreground">Review data. Rows with errors (red) or potential duplicates (yellow) need attention. Resolve duplicates before importing.</p>
            <ScrollArea className="flex-grow border rounded-md min-h-0"> 
              <Table>
                <TableHeader>
                  <TableRow>
                    {MAPPABLE_APP_FIELDS.map(field => <TableHead key={field.key}>{field.label}</TableHead>)}
                    <TableHead>Import Status / Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.map((item, index) => (
                    <TableRow
                        key={item._rowIndex ?? index}
                        className={cn(
                            item._importErrors && item._importErrors.length > 0 && !item._isPotentialDuplicate && 'bg-destructive/10 hover:bg-destructive/15',
                            item._isPotentialDuplicate && !item._duplicateResolutionAction && 'bg-yellow-100/50 dark:bg-yellow-900/30 hover:bg-yellow-200/50 dark:hover:bg-yellow-800/40',
                            item._isPotentialDuplicate && item._duplicateResolutionAction === 'skip_import' && 'opacity-60 bg-slate-500/10',
                            item._isPotentialDuplicate && item._duplicateResolutionAction === 'map_to_existing' && !item._selectedExistingItemId && 'bg-orange-100/50 dark:bg-orange-900/30'
                        )}
                    >
                      {MAPPABLE_APP_FIELDS.map(appField => (
                         <TableCell key={appField.key} className="truncate max-w-[150px] text-xs">{(item as any)[appField.key] ?? '-'}</TableCell>
                      ))}
                      <TableCell className="min-w-[250px]">
                        {item._isPotentialDuplicate ? (
                          <div className="space-y-1">
                            <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300 mb-1">
                                <AlertTriangle className="inline h-3 w-3 mr-1"/>Potentially matches: {getDisplayValue(item._existingDuplicateDetails?.name)}
                            </Badge>
                            <Select value={item._duplicateResolutionAction || ""} onValueChange={(value) => handleDuplicateResolutionChange(index, value as ParsedItem['_duplicateResolutionAction'])}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Resolve duplicate..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="import_as_new">Import as New Item</SelectItem>
                                    <SelectItem value="map_to_existing">Map to Existing Item (Update Stock)</SelectItem>
                                    <SelectItem value="skip_import">Skip This Row</SelectItem>
                                </SelectContent>
                            </Select>
                            {item._duplicateResolutionAction === 'map_to_existing' && (
                                <Select value={item._selectedExistingItemId || ""} onValueChange={(value) => handleDuplicateResolutionChange(index, 'map_to_existing', value)}>
                                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue placeholder="Select existing item to map" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                        {existingItems.map(exItem => <SelectItem key={exItem.id} value={exItem.id}>{getDisplayValue(exItem.name)} (ID: ...{exItem.id.slice(-4)})</SelectItem>)}
                                        </SelectGroup>
                                        {existingItems.length === 0 && <SelectItem value="NO_EXISTING_ITEMS_MAP_INV_IMP" disabled>No existing items in inventory</SelectItem>}
                                    </SelectContent>
                                </Select>
                            )}
                          </div>
                        ) : item._importErrors && item._importErrors.length > 0 ? (
                          <Badge variant="destructive" className="text-xs"><AlertCircle className="inline h-3 w-3 mr-1"/>Error</Badge>
                        ) : (
                          <Badge variant="default" className="text-xs bg-green-600 hover:bg-green-700 text-white"><CheckCircle className="inline h-3 w-3 mr-1"/>Ready</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
            {(previewData.some(item => item._importErrors && item._importErrors.length > 0)) && (
                 <ScrollArea className="mt-2 p-2 border rounded-md max-h-28 bg-muted/30 dark:bg-muted/10 flex-shrink-0">
                    <div className="flex justify-between items-center mb-1">
                        <p className="text-sm font-semibold text-destructive">Error &amp; Resolution Details:</p>
                        <Button variant="ghost" size="sm" onClick={handleCopyErrors} className="text-xs h-auto py-0.5 px-1.5">
                            <Copy className="mr-1 h-3 w-3" /> Copy Errors
                        </Button>
                    </div>
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 10).map((item) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-${item._rowIndex}`} className={cn("text-xs mb-0.5", item._isPotentialDuplicate && !item._duplicateResolutionAction ? "text-yellow-700 dark:text-yellow-400" : "text-destructive")}>
                               <span className="font-medium">Row { (item._rowIndex ?? 0) + 2 }</span> ({getDisplayValue(item.name) || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).length > 10 && (
                        <p className="text-xs text-muted-foreground mt-1">...and more issues not shown.</p>
                    )}
                 </ScrollArea>
            )}
            <div className="pt-4 flex justify-end flex-shrink-0"> 
                <Button onClick={handleImportConfirm} disabled={internalIsLoading || previewData.length === 0 || !allDuplicatesResolved || previewData.every(item => (item._importErrors && item._importErrors.length > 0) || item._duplicateResolutionAction === 'skip_import' || (item._isPotentialDuplicate && !item._duplicateResolutionAction))}>
                    {internalIsLoading ? 'Importing...' : `Confirm Import (${previewData.filter(item => ((!item._importErrors || item._importErrors.length === 0) || (item._isPotentialDuplicate && item._duplicateResolutionAction && item._duplicateResolutionAction !== 'skip_import' && (item._duplicateResolutionAction !== 'map_to_existing' || item._selectedExistingItemId) ) ) && !((item._importErrors && item._importErrors.length > 0) && !(item._isPotentialDuplicate && (item._duplicateResolutionAction === 'import_as_new' || item._duplicateResolutionAction === 'map_to_existing')))).length} valid)`}
                </Button>
            </div>
          </div>
        )}
         {isPreviewStep && !internalIsLoading && previewData.length === 0 && (
            <div className="py-10 text-center text-muted-foreground flex-grow min-h-0">
                <p>No data rows were found/parsed. Check file or mappings.</p>
            </div>
        )}

        <DialogFooter className={cn("pt-4 mt-auto flex-shrink-0", (isMappingStep || isPreviewStep) && "hidden sm:flex" )}>
          <DialogClose asChild><Button type="button" variant="outline" onClick={onCloseDialog}>Cancel</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
