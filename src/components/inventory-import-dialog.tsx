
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
import { useInventoryStore, useSettingsStore } from '@/lib/store';
import type { ItemFormValues } from '@/lib/schemas';
import { itemFormSchema } from '@/lib/schemas';
import * as Papa from 'papaparse';
// XLSX removed as we are focusing on CSV only for inventory import now
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { logAuditEvent } from '@/lib/audit-logger';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, HelpCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InventoryImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedItem = Partial<ItemFormValues> & { _originalRow?: any; _importErrors?: string[]; _rowIndex?: number; _isDuplicate?: boolean };

const DEFAULT_HEADER_MAPPING_SUGGESTIONS: Record<string, keyof ItemFormValues> = {
  'Name': 'name',
  'Item Name': 'name',
  'Product Name': 'name',
  'Category': 'category',
  'Type': 'category',
  'Quantity': 'quantity',
  'Qty': 'quantity',
  'Stock': 'quantity',
  'Current Stock': 'quantity',
  'Items In Stock': 'quantity',
  'Unit': 'unit',
  'Measurement': 'unit',
  'Reorder Point': 'reorderPoint',
  'Min Stock': 'reorderPoint',
  'Restock Number': 'reorderPoint',
  'Minimum Stock Level': 'reorderPoint',
  'Description': 'description',
  'Item Description': 'description',
  'Details': 'description',
  'Location': 'location',
  'Storage Location': 'location',
  'Supplier': 'supplier',
  'Vendor': 'supplier',
};

const MAPPABLE_APP_FIELDS: Array<{ key: keyof ItemFormValues; label: string; required: boolean; description?: string }> = [
    { key: 'name', label: 'Item Name', required: true, description: "The primary name of the inventory item." },
    { key: 'description', label: 'Item Description', required: false, description: "Optional: A brief description of the item." },
    { key: 'category', label: 'Category', required: true, description: "The category the item belongs to (e.g., Stationery, Electronics)." },
    { key: 'quantity', label: 'Quantity (Items In Stock)', required: true, description: "The current stock quantity (must be a whole number)." },
    { key: 'unit', label: 'Unit', required: true, description: "The unit of measurement (e.g., pcs, box, kg)." },
    { key: 'reorderPoint', label: 'Reorder Point (Restock Number)', required: false, description: "Optional: Minimum stock level before reordering. Defaults to 0." },
    { key: 'location', label: 'Location', required: false, description: "Optional: The storage location of the item." },
    { key: 'supplier', label: 'Supplier', required: false, description: "Optional: The supplier of the item." },
];


export function InventoryImportDialog({ isOpen, onClose }: InventoryImportDialogProps) {
  const { toast } = useToast();
  const { addItem: addItemToStore, items: storeExistingItems } = useInventoryStore();
  const existingItems = React.useMemo(() => storeExistingItems || [], [storeExistingItems]);


  const { categories, units, locations, suppliers, addCategory, addUnit, addLocation: addLocationToStore, addSupplier } = useSettingsStore();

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
  
  const [isLoading, setIsLoading] = React.useState(false);
  const [mappingErrors, setMappingErrors] = React.useState<string[]>([]);


  const resetState = () => {
    setFile(null);
    setFileName(null);
    setRawParsedRows([]);
    setFileHeaders([]);
    setUserColumnMappings(initialUserColumnMappings);
    setIsMappingStep(false);
    setIsPreviewStep(false);
    setPreviewData([]);
    setIsLoading(false);
    setMappingErrors([]);
  };

  const onCloseDialog = () => {
    resetState();
    onClose();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    resetState(); 
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      if (!selectedFile.name.endsWith('.csv')) {
        toast({ title: "Unsupported File Type", description: "Please upload a CSV file.", variant: "destructive" });
        setFile(null);
        setFileName(null);
        event.target.value = ''; // Reset file input
        return;
      }
      setFile(selectedFile);
      setFileName(selectedFile.name);
      parseFile(selectedFile);
    }
  };

  const parseFile = (selectedFile: File) => {
    setIsLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const fileContent = e.target?.result as string;
        if (!fileContent) {
          toast({ title: "Error Reading File", description: "Could not read file content.", variant: "destructive" });
          setIsLoading(false); return;
        }

        let data: any[] = [];
        let headersFromFile: string[] = [];

        // CSV Parsing
        const result = Papa.parse(fileContent, { header: true, skipEmptyLines: true, dynamicTyping: false });
        if (result.errors.length > 0) {
          toast({ title: "CSV Parsing Error", description: result.errors[0].message, variant: "destructive"});
          setIsLoading(false); return;
        }
        data = result.data;
        headersFromFile = result.meta.fields || [];
        
        if (headersFromFile.filter(h => h.trim() !== "").length === 0 && data.length > 0) {
            toast({ title: "Missing Headers", description: "The uploaded CSV file appears to be missing a header row or all headers are empty.", variant: "destructive" });
            setIsLoading(false); return;
        }

        setRawParsedRows(data);
        setFileHeaders(headersFromFile.filter(h => h.trim() !== "")); 
        
        const newMappings = { ...initialUserColumnMappings };
        MAPPABLE_APP_FIELDS.forEach(appField => {
            const foundHeader = headersFromFile.find(hFileHeader => 
                hFileHeader.trim() !== "" && 
                (DEFAULT_HEADER_MAPPING_SUGGESTIONS[hFileHeader.trim()] === appField.key || 
                hFileHeader.trim().toLowerCase() === appField.label.toLowerCase() || 
                hFileHeader.trim().toLowerCase() === appField.key.toLowerCase())
            );
            if (foundHeader) {
                newMappings[appField.key] = foundHeader;
            }
        });
        setUserColumnMappings(newMappings);
        setIsMappingStep(true);

      } catch (error) {
        console.error("Error parsing file:", error);
        toast({ title: "Error Parsing File", description: `Could not parse the CSV file. ${ (error as Error).message }`, variant: "destructive" });
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Error parsing file ${selectedFile.name}: ${ (error as Error).message}`, 'failure');
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(selectedFile);
  };
  
  const getItemIdentifier = (name?: string, description?: string) => {
    return `${(name || '').toLowerCase()}|||${(description || '').toLowerCase()}`;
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

    const currentStoreItemIdentifiers = existingItems.map(item => getItemIdentifier(item.name, item.description));

    const dataForPreview: ParsedItem[] = rawParsedRows.map((row, rowIndex) => {
      const mappedRow: ParsedItem = { _originalRow: row, _importErrors: [], _rowIndex: rowIndex, _isDuplicate: false };
      MAPPABLE_APP_FIELDS.forEach(appField => {
        const fileHeader = userColumnMappings[appField.key];
        if (fileHeader && Object.prototype.hasOwnProperty.call(row, fileHeader)) {
          let value: any = row[fileHeader];
          if (appField.key === 'quantity' || appField.key === 'reorderPoint') {
            const numValue = Number(value);
            if (value === null || value === undefined || String(value).trim() === "" && appField.key === 'reorderPoint') { // Allow empty reorderPoint
                value = appField.key === 'reorderPoint' ? 0 : 0; // Default reorderPoint to 0 if empty
            } else if (isNaN(numValue) || numValue < 0) {
              mappedRow._importErrors?.push(`${appField.label} ('${value}') must be a non-negative number.`);
              value = appField.key === 'reorderPoint' ? 0 : 0; 
            } else {
              value = Math.floor(numValue);
            }
          } else if (value === null || value === undefined) {
            value = "";
          } else {
            value = String(value).trim(); 
          }
          (mappedRow as any)[appField.key] = value;
        } else if (appField.required) {
            mappedRow._importErrors?.push(`Missing value for required field: ${appField.label}.`);
        } else if (appField.key === 'reorderPoint') { // Ensure reorderPoint has a default if not mapped and optional
             (mappedRow as any)[appField.key] = 0;
        }
      });
      
      if (mappedRow.name) {
        const itemIdentifier = getItemIdentifier(mappedRow.name, mappedRow.description);
        if (currentStoreItemIdentifiers.includes(itemIdentifier)) {
            mappedRow._isDuplicate = true; 
            mappedRow._importErrors?.push(`Item with name "${mappedRow.name}" and description "${mappedRow.description || ''}" already exists in inventory. It will be skipped.`);
        }
      }

      return mappedRow;
    });
    
    setPreviewData(dataForPreview);
    setIsMappingStep(false);
    setIsPreviewStep(true);
  };

  const handleImportConfirm = () => {
    if (previewData.length === 0) {
      toast({ title: "No Data to Import", description: "No data available in preview.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    let successCount = 0;
    let errorCount = 0;
    let duplicateSkipCount = 0;
    const newlyAddedThisBatchIdentifiers: string[] = []; 

    const finalDataForImport = [...previewData]; 

    finalDataForImport.forEach((itemData, index) => {
      const importErrors: string[] = [...(itemData._importErrors || [])].filter(err => !err.includes("already exists in inventory"));
      const finalItemForValidation: Partial<ItemFormValues> = { ...itemData };
      delete finalItemForValidation._originalRow;
      delete finalItemForValidation._importErrors;
      delete finalItemForValidation._rowIndex;
      delete finalItemForValidation._isDuplicate; 

      if (itemData._isDuplicate) {
        duplicateSkipCount++;
        // Ensure the specific duplicate error message is kept if it exists
        if (!finalDataForImport[index]._importErrors?.some(e => e.includes("already exists"))) {
            finalDataForImport[index]._importErrors = [...(finalDataForImport[index]._importErrors || []), `Item with name "${itemData.name}" and description "${itemData.description || ''}" already exists in inventory and was skipped.`];
        }
        return; 
      }
      
      if (finalItemForValidation.reorderPoint === undefined || finalItemForValidation.reorderPoint === null || String(finalItemForValidation.reorderPoint).trim() === "") {
        finalItemForValidation.reorderPoint = 0;
      }


      const validation = itemFormSchema.safeParse(finalItemForValidation);
      if (!validation.success) {
        validation.error.errors.forEach(err => importErrors.push(`${err.path.join('.') || 'Item'}: ${err.message}`));
      }
      
      if (importErrors.length > 0) {
        errorCount++;
        finalDataForImport[index]._importErrors = importErrors;
        return;
      }
      
      const validatedData = validation.data as ItemFormValues;
      const itemIdentifier = getItemIdentifier(validatedData.name, validatedData.description);

      if (existingItems.some(existing => getItemIdentifier(existing.name, existing.description) === itemIdentifier)) {
        importErrors.push(`Item name "${validatedData.name}" with description "${validatedData.description || ''}" already exists (final check).`);
        duplicateSkipCount++;
        finalDataForImport[index]._importErrors = importErrors;
        finalDataForImport[index]._isDuplicate = true; 
        return;
      }

      if (newlyAddedThisBatchIdentifiers.includes(itemIdentifier)) {
        importErrors.push(`Item name "${validatedData.name}" with description "${validatedData.description || ''}" is duplicated in the import file.`);
        duplicateSkipCount++;
        finalDataForImport[index]._importErrors = importErrors;
        finalDataForImport[index]._isDuplicate = true;
        return;
      }
      
      if (validatedData.category && !categories.includes(validatedData.category)) {
        const catResult = addCategory(validatedData.category);
        if (!catResult.success) importErrors.push(`Failed to add new category: ${catResult.message}`);
      }
      if (validatedData.unit && !units.includes(validatedData.unit)) {
        const unitResult = addUnit(validatedData.unit);
         if (!unitResult.success) importErrors.push(`Failed to add new unit: ${unitResult.message}`);
      }
      if (validatedData.location && !locations.some(l => l.name === validatedData.location)) {
        const locResult = addLocationToStore({ name: validatedData.location, description: `Imported with ${validatedData.name}`});
        if (!locResult) importErrors.push(`Failed to add new location: ${validatedData.location}`);
      }
      if (validatedData.supplier && !suppliers.includes(validatedData.supplier)) {
        const supResult = addSupplier(validatedData.supplier);
         if (!supResult.success) importErrors.push(`Failed to add new supplier: ${supResult.message}`);
      }

      if (importErrors.length > 0) { 
        errorCount++;
        finalDataForImport[index]._importErrors = importErrors;
        return;
      }

      try {
        addItemToStore(validatedData);
        successCount++;
        newlyAddedThisBatchIdentifiers.push(itemIdentifier); 
        finalDataForImport[index]._importErrors = []; 
      } catch (e: any) {
        errorCount++;
        importErrors.push(`Failed to add item to store: ${e.message}`);
        finalDataForImport[index]._importErrors = importErrors;
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Failed to add item "${validatedData.name}" during import: ${e.message}`, 'failure', undefined, undefined, validatedData);
      }
    });
    
    setPreviewData(finalDataForImport); 
    setIsLoading(false);

    if (successCount > 0) {
      toast({ title: "Import Processed", description: `${successCount} item(s) imported successfully.` });
      logAuditEvent('IMPORT_ITEMS_SUCCESS', `${successCount} items imported. Identifiers: ${newlyAddedThisBatchIdentifiers.slice(0,5).join(', ')}${newlyAddedThisBatchIdentifiers.length > 5 ? '...' : ''}`, 'success');
    }
    if (duplicateSkipCount > 0) {
        toast({ title: "Duplicates Skipped", description: `${duplicateSkipCount} duplicate item(s) were skipped.`, variant: "default", duration: 7000 });
    }
    if (errorCount > 0) {
      toast({ title: "Import Errors", description: `${errorCount} item(s) had errors and were not imported. Check table for details.`, variant: "destructive", duration: 7000 });
      logAuditEvent('IMPORT_ITEMS_PARTIAL_FAILURE', `${errorCount} items failed to import due to errors. ${duplicateSkipCount} duplicates skipped.`, 'failure');
    }
    
    if (successCount > 0 && errorCount === 0 && duplicateSkipCount === 0) {
      onCloseDialog(); 
    } else if (successCount === 0 && errorCount === 0 && duplicateSkipCount === 0 && previewData.length > 0){
      toast({ title: "No Items Imported", description: "No items were imported. Please check your file and mappings.", variant: "destructive" });
    } else if (successCount === 0 && errorCount === 0 && duplicateSkipCount === 0 && previewData.length === 0) {
       toast({ title: "No Data", description: "The file had no data rows to import after headers.", variant: "destructive" });
    }
  };

  const allRequiredFieldsMapped = React.useMemo(() => {
    return MAPPABLE_APP_FIELDS.every(appField => !appField.required || !!userColumnMappings[appField.key]);
  }, [userColumnMappings]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {if(!open) onCloseDialog()}}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Inventory Data</DialogTitle>
          <DialogDescription>
            Upload a CSV file with your inventory data. Map your file columns to the application fields, then review and confirm the import.
          </DialogDescription>
        </DialogHeader>

        {!isMappingStep && !isPreviewStep && (
            <div className="grid gap-4 py-4">
            <Label htmlFor="inventory-file-upload">Upload CSV File</Label>
            <Input id="inventory-file-upload" type="file" accept=".csv" onChange={handleFileChange} disabled={isLoading} />
            {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
            </div>
        )}
        
        {isLoading && <div className="flex justify-center items-center py-10"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing, please wait...</p></div>}

        {isMappingStep && !isLoading && fileHeaders.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-4 py-4">
            <h3 className="text-lg font-semibold">Map Your File Columns</h3>
            <p className="text-sm text-muted-foreground">
              Select the column from your uploaded CSV file that corresponds to each application field. Required fields are marked with an asterisk (*).
            </p>
            {mappingErrors.length > 0 && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm space-y-1">
                    {mappingErrors.map((err, i) => <p key={i}><AlertCircle className="inline h-4 w-4 mr-1" />{err}</p>)}
                </div>
            )}
            <ScrollArea className="flex-grow pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {MAPPABLE_APP_FIELDS.map(appField => (
                    <div key={appField.key} className="space-y-1.5">
                    <Label htmlFor={`map-${appField.key}`}>
                        {appField.label} {appField.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Select
                        value={userColumnMappings[appField.key] || ""}
                        onValueChange={(value) => setUserColumnMappings(prev => ({ ...prev, [appField.key]: value === "NONE_MAPPABLE_FIELD" ? null : value }))}
                    >
                        <SelectTrigger id={`map-${appField.key}`}>
                        <SelectValue placeholder="Select column from your file" />
                        </SelectTrigger>
                        <SelectContent>
                        <SelectItem value="NONE_MAPPABLE_FIELD" className="italic text-muted-foreground">-- Do Not Map --</SelectItem>
                        {fileHeaders.map(header => ( 
                            <SelectItem key={header} value={header}>{header}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                    {appField.description && <p className="text-xs text-muted-foreground">{appField.description}</p>}
                    </div>
                ))}
                </div>
            </ScrollArea>
            <div className="pt-4 flex justify-end">
                <Button onClick={handleConfirmMapping} disabled={!allRequiredFieldsMapped || isLoading}>
                    Confirm Mappings &amp; Preview
                </Button>
            </div>
          </div>
        )}

        {isPreviewStep && !isLoading && previewData.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-2 py-4">
            <h3 className="text-lg font-semibold">Reconciliation Preview</h3>
            <p className="text-sm text-muted-foreground">
              Review the data to be imported. Items with errors (red) or duplicates (yellow) will be skipped. Correct your file or mappings if needed.
            </p>
            <ScrollArea className="flex-grow border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    {MAPPABLE_APP_FIELDS.map(field => <TableHead key={field.key}>{field.label}</TableHead>)}
                    <TableHead>Import Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.map((item, index) => (
                    <TableRow 
                        key={item._rowIndex ?? index} 
                        className={cn(
                            item._importErrors && item._importErrors.length > 0 && !item._isDuplicate && 'bg-destructive/10 hover:bg-destructive/15',
                            item._isDuplicate && 'bg-yellow-100/50 dark:bg-yellow-900/30 hover:bg-yellow-200/50 dark:hover:bg-yellow-800/40'
                        )}
                    >
                      {MAPPABLE_APP_FIELDS.map(appField => (
                         <TableCell key={appField.key} className="truncate max-w-[150px] text-xs">{(item as any)[appField.key] ?? '-'}</TableCell>
                      ))}
                      <TableCell>
                        {item._isDuplicate ? (
                             <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300">
                                <AlertTriangle className="inline h-3 w-3 mr-1"/>Duplicate
                             </Badge>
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
                 <ScrollArea className="mt-2 p-2 border rounded-md max-h-28 bg-muted/30 dark:bg-muted/10">
                    <p className="text-sm font-semibold text-destructive mb-1">Error &amp; Duplicate Details:</p>
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 10).map((item) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-${item._rowIndex}`} className={cn("text-xs mb-0.5", item._isDuplicate ? "text-yellow-700 dark:text-yellow-400" : "text-destructive")}>
                               <span className="font-medium">Row { (item._rowIndex ?? 0) + 2 }</span> ({item.name || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).length > 10 && (
                        <p className="text-xs text-muted-foreground mt-1">...and more issues not shown.</p>
                    )}
                 </ScrollArea>
            )}
            <div className="pt-4 flex justify-end">
                <Button onClick={handleImportConfirm} disabled={isLoading || previewData.length === 0 || previewData.every(item => (item._importErrors && item._importErrors.length > 0) || item._isDuplicate)}>
                    {isLoading ? 'Importing...' : `Confirm Import (${previewData.filter(item => (!item._importErrors || item._importErrors.length === 0) && !item._isDuplicate).length} valid rows)`}
                </Button>
            </div>
          </div>
        )}
         {isPreviewStep && !isLoading && previewData.length === 0 && (
            <div className="py-10 text-center text-muted-foreground">
                <p>No data rows were found in the file after applying mappings, or all rows had critical mapping issues.</p>
                <p className="mt-2">Please check your file content and column mappings.</p>
            </div>
        )}


        <DialogFooter className={cn("pt-4 mt-auto", (isMappingStep || isPreviewStep) && "hidden sm:flex" )}>
          <DialogClose asChild>
            <Button type="button" variant="outline" onClick={onCloseDialog}>Cancel</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

