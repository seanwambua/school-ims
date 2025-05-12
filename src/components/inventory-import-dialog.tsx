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
import * as XLSX from 'xlsx';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { logAuditEvent } from '@/lib/audit-logger';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InventoryImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedItem = Partial<ItemFormValues> & { _originalRow?: any; _importErrors?: string[]; _rowIndex?: number };

// Define expected headers (from user file) and their corresponding ItemFormValues keys (application fields)
// This is used for initial auto-mapping suggestions.
const DEFAULT_HEADER_MAPPING_SUGGESTIONS: Record<string, keyof ItemFormValues> = {
  'Name': 'name',
  'Item Name': 'name',
  'Product Name': 'name',
  'Category': 'category',
  'Type': 'category',
  'Quantity': 'quantity',
  'Qty': 'quantity',
  'Stock': 'quantity',
  'Unit': 'unit',
  'Measurement': 'unit',
  'Reorder Point': 'reorderPoint',
  'Min Stock': 'reorderPoint',
  'Description': 'description',
  'Details': 'description',
  'Location': 'location',
  'Storage Location': 'location',
  'Supplier': 'supplier',
  'Vendor': 'supplier',
};

// Define the application fields that the user needs to map.
const MAPPABLE_APP_FIELDS: Array<{ key: keyof ItemFormValues; label: string; required: boolean; description?: string }> = [
    { key: 'name', label: 'Item Name', required: true, description: "The primary name of the inventory item." },
    { key: 'category', label: 'Category', required: true, description: "The category the item belongs to (e.g., Stationery, Electronics)." },
    { key: 'quantity', label: 'Quantity', required: true, description: "The current stock quantity (must be a whole number)." },
    { key: 'unit', label: 'Unit', required: true, description: "The unit of measurement (e.g., pcs, box, kg)." },
    { key: 'reorderPoint', label: 'Reorder Point', required: true, description: "The minimum stock level before reordering (must be a whole number)." },
    { key: 'description', label: 'Description', required: false, description: "Optional: A brief description of the item." },
    { key: 'location', label: 'Location', required: false, description: "Optional: The storage location of the item." },
    { key: 'supplier', label: 'Supplier', required: false, description: "Optional: The supplier of the item." },
];


export function InventoryImportDialog({ isOpen, onClose }: InventoryImportDialogProps) {
  const { toast } = useToast();
  const { addItem: addItemToStore, items: existingItems } = useInventoryStore();
  const { categories, units, locations, addCategory, addUnit, addLocation: addLocationToStore } = useSettingsStore();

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
    resetState(); // Reset everything when a new file is selected
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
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
        const fileContent = e.target?.result;
        if (!fileContent) {
          toast({ title: "Error Reading File", description: "Could not read file content.", variant: "destructive" });
          setIsLoading(false); return;
        }

        let data: any[] = [];
        let headersFromFile: string[] = [];

        if (selectedFile.name.endsWith('.csv')) {
          const result = Papa.parse(fileContent as string, { header: true, skipEmptyLines: true, dynamicTyping: false });
          if (result.errors.length > 0) {
            toast({ title: "CSV Parsing Error", description: result.errors[0].message, variant: "destructive"});
            setIsLoading(false); return;
          }
          data = result.data;
          headersFromFile = result.meta.fields || [];
        } else if (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls')) {
          const workbook = XLSX.read(fileContent, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          data = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: "" });
          
          if (data.length > 0 && Array.isArray(data[0])) {
            headersFromFile = data[0].map(String);
            data = data.slice(1).map((row: any[]) => {
              const obj: Record<string, any> = {};
              headersFromFile.forEach((header, index) => {
                obj[header] = row[index] !== undefined ? String(row[index]) : "";
              });
              return obj;
            });
          }
        } else {
          toast({ title: "Unsupported File Type", description: "Please upload a CSV or Excel (XLS, XLSX) file.", variant: "destructive" });
          setIsLoading(false); return;
        }
        
        if (headersFromFile.length === 0 && data.length > 0) {
            toast({ title: "Missing Headers", description: "The uploaded file appears to be missing a header row. Please ensure your file has headers.", variant: "destructive" });
            setIsLoading(false); return;
        }

        setRawParsedRows(data);
        setFileHeaders(headersFromFile);
        
        // Attempt auto-mapping
        const newMappings = { ...initialUserColumnMappings };
        MAPPABLE_APP_FIELDS.forEach(appField => {
            const foundHeader = headersFromFile.find(hFileHeader => 
                DEFAULT_HEADER_MAPPING_SUGGESTIONS[hFileHeader.trim()] === appField.key || // Check against suggested map
                hFileHeader.trim().toLowerCase() === appField.label.toLowerCase() || // Direct match with label
                hFileHeader.trim().toLowerCase() === appField.key.toLowerCase() // Direct match with key
            );
            if (foundHeader) {
                newMappings[appField.key] = foundHeader;
            }
        });
        setUserColumnMappings(newMappings);
        setIsMappingStep(true);

      } catch (error) {
        console.error("Error parsing file:", error);
        toast({ title: "Error Parsing File", description: `Could not parse the file. ${ (error as Error).message }`, variant: "destructive" });
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Error parsing file ${selectedFile.name}: ${ (error as Error).message}`, 'failure');
      } finally {
        setIsLoading(false);
      }
    };

    if (selectedFile.name.endsWith('.csv')) reader.readAsText(selectedFile);
    else reader.readAsArrayBuffer(selectedFile);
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
    setMappingErrors([]); // Clear previous errors

    // Process data using the confirmed mappings
    const dataForPreview: ParsedItem[] = rawParsedRows.map((row, rowIndex) => {
      const mappedRow: ParsedItem = { _originalRow: row, _importErrors: [], _rowIndex: rowIndex };
      MAPPABLE_APP_FIELDS.forEach(appField => {
        const fileHeader = userColumnMappings[appField.key];
        if (fileHeader && Object.prototype.hasOwnProperty.call(row, fileHeader)) {
          let value: any = row[fileHeader];
          if (appField.key === 'quantity' || appField.key === 'reorderPoint') {
            const numValue = Number(value);
            if (isNaN(numValue) || numValue < 0) {
              mappedRow._importErrors?.push(`${appField.label} ('${value}') must be a non-negative number.`);
              value = appField.key === 'reorderPoint' ? 0 : 0; // default for reorderPoint can be 0
            } else {
              value = Math.floor(numValue);
            }
          } else if (value === null || value === undefined) {
            value = "";
          } else {
            value = String(value).trim(); // Trim string values
          }
          (mappedRow as any)[appField.key] = value;
        } else if (appField.required) {
            // This case should ideally be caught by mapping validation, but as a fallback
            mappedRow._importErrors?.push(`Missing value for required field: ${appField.label}.`);
        }
      });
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
    const importedItemNames: string[] = [];
    const finalDataForImport = [...previewData]; // Work on a copy

    finalDataForImport.forEach((itemData, index) => {
      const importErrors: string[] = [...(itemData._importErrors || [])]; // Preserve initial mapping/coercion errors
      const finalItemForValidation: Partial<ItemFormValues> = { ...itemData };
      delete finalItemForValidation._originalRow;
      delete finalItemForValidation._importErrors;
      delete finalItemForValidation._rowIndex;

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

      if (validatedData.category && !categories.includes(validatedData.category)) addCategory(validatedData.category);
      if (validatedData.unit && !units.includes(validatedData.unit)) addUnit(validatedData.unit);
      if (validatedData.location && !locations.some(l => l.name === validatedData.location)) {
        addLocationToStore({ name: validatedData.location, description: `Imported with ${validatedData.name}`});
      }
      if (existingItems.some(existing => existing.name.toLowerCase() === validatedData.name.toLowerCase())) {
        importErrors.push("Item with this name already exists.");
        errorCount++;
        finalDataForImport[index]._importErrors = importErrors;
        return;
      }

      try {
        addItemToStore(validatedData);
        successCount++;
        importedItemNames.push(validatedData.name);
        finalDataForImport[index]._importErrors = []; // Clear errors on success for this item
      } catch (e: any) {
        errorCount++;
        importErrors.push(`Failed to add: ${e.message}`);
        finalDataForImport[index]._importErrors = importErrors;
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Failed to add item "${validatedData.name}" during import: ${e.message}`, 'failure', undefined, undefined, validatedData);
      }
    });
    
    setPreviewData(finalDataForImport); // Update preview data with any new errors
    setIsLoading(false);

    if (successCount > 0) {
      toast({ title: "Import Processed", description: `${successCount} item(s) imported successfully.` });
      logAuditEvent('IMPORT_ITEMS_SUCCESS', `${successCount} items imported. Names: ${importedItemNames.slice(0,5).join(', ')}${importedItemNames.length > 5 ? '...' : ''}`, 'success');
    }
    if (errorCount > 0) {
      toast({ title: "Import Errors", description: `${errorCount} item(s) had errors and were not imported. Check table for details.`, variant: "destructive", duration: 7000 });
      logAuditEvent('IMPORT_ITEMS_PARTIAL_FAILURE', `${errorCount} items failed to import.`, 'failure');
    }
    
    if (successCount > 0 && errorCount === 0) {
      onCloseDialog(); 
    } else if (successCount === 0 && errorCount === 0 && previewData.length > 0){
      toast({ title: "No Items Imported", description: "No items were imported. Please check your file and mappings.", variant: "destructive" });
    } else if (successCount === 0 && errorCount === 0 && previewData.length === 0) {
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
          <DialogTitle>Import Inventory Items</DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel file. Map your file columns to the application fields, then review and confirm the import.
          </DialogDescription>
        </DialogHeader>

        {!isMappingStep && !isPreviewStep && (
            <div className="grid gap-4 py-4">
            <Label htmlFor="inventory-file-upload">Upload File</Label>
            <Input id="inventory-file-upload" type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={handleFileChange} disabled={isLoading} />
            {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
            </div>
        )}
        
        {isLoading && <div className="flex justify-center items-center py-10"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing, please wait...</p></div>}

        {isMappingStep && !isLoading && fileHeaders.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-4 py-4">
            <h3 className="text-lg font-semibold">Map Your File Columns</h3>
            <p className="text-sm text-muted-foreground">
              Select the column from your uploaded file that corresponds to each application field. Required fields are marked with an asterisk (*).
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
                    Confirm Mappings & Preview
                </Button>
            </div>
          </div>
        )}

        {isPreviewStep && !isLoading && previewData.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-2 py-4">
            <h3 className="text-lg font-semibold">Reconciliation Preview</h3>
            <p className="text-sm text-muted-foreground">
              Review the data to be imported. Items with errors (highlighted in red) will not be imported. Correct your file or mappings if needed.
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
                    <TableRow key={item._rowIndex ?? index} className={item._importErrors && item._importErrors.length > 0 ? 'bg-destructive/10 hover:bg-destructive/15' : ''}>
                      {MAPPABLE_APP_FIELDS.map(appField => (
                         <TableCell key={appField.key} className="truncate max-w-[150px] text-xs">{(item as any)[appField.key] ?? '-'}</TableCell>
                      ))}
                      <TableCell>
                        {item._importErrors && item._importErrors.length > 0 ? (
                          <Badge variant="destructive" className="text-xs"><AlertCircle className="inline h-3 w-3 mr-1"/>Error</Badge>
                        ) : (
                          <Badge variant="success" className="text-xs"><CheckCircle className="inline h-3 w-3 mr-1"/>Ready</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
            {previewData.some(item => item._importErrors && item._importErrors.length > 0) && (
                 <ScrollArea className="mt-2 p-2 border rounded-md max-h-28 bg-destructive/5">
                    <p className="text-sm font-semibold text-destructive mb-1">Error Details:</p>
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 10).map((item) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-${item._rowIndex}`} className="text-xs text-destructive mb-0.5">
                               <span className="font-medium">Row { (item._rowIndex ?? 0) + 2 }</span> ({item.name || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).length > 10 && (
                        <p className="text-xs text-destructive mt-1">...and more errors not shown.</p>
                    )}
                 </ScrollArea>
            )}
            <div className="pt-4 flex justify-end">
                <Button onClick={handleImportConfirm} disabled={isLoading || previewData.length === 0 || previewData.every(item => item._importErrors && item._importErrors.length > 0)}>
                    {isLoading ? 'Importing...' : `Confirm Import (${previewData.filter(item => !item._importErrors || item._importErrors.length === 0).length} valid rows)`}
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
          {/* Main action buttons are now part of their respective steps */}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
