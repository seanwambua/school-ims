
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

interface InventoryImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedItem = Partial<ItemFormValues> & { _originalRow?: any; _importErrors?: string[] };

// Define expected headers and their corresponding ItemFormValues keys
const HEADER_MAPPING: Record<string, keyof ItemFormValues> = {
  'Name': 'name',
  'Category': 'category',
  'Quantity': 'quantity',
  'Unit': 'unit',
  'Reorder Point': 'reorderPoint',
  'Description': 'description',
  'Location': 'location',
  'Supplier': 'supplier',
};
const REQUIRED_HEADERS: (keyof ItemFormValues)[] = ['name', 'category', 'quantity', 'unit', 'reorderPoint'];


export function InventoryImportDialog({ isOpen, onClose }: InventoryImportDialogProps) {
  const { toast } = useToast();
  const { addItem: addItemToStore, items: existingItems } = useInventoryStore();
  const { categories, units, locations, addCategory, addUnit, addLocation } = useSettingsStore();

  const [file, setFile] = React.useState<File | null>(null);
  const [parsedData, setParsedData] = React.useState<ParsedItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setParsedData([]); // Reset previous data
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
          setIsLoading(false);
          return;
        }

        let rawData: any[] = [];
        if (selectedFile.name.endsWith('.csv')) {
          const result = Papa.parse(fileContent as string, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: false, // Keep all as strings for now, coerce later
          });
          rawData = result.data;
        } else if (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls')) {
          const workbook = XLSX.read(fileContent, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 , raw: false, defval: ""});
          // Convert array of arrays to array of objects if headers are present
          if (rawData.length > 0 && Array.isArray(rawData[0])) {
            const headers: string[] = rawData[0].map(String);
            rawData = rawData.slice(1).map((row: any[]) => {
              const obj: Record<string, any> = {};
              headers.forEach((header, index) => {
                obj[header] = row[index] !== undefined ? String(row[index]) : "";
              });
              return obj;
            });
          }
        } else {
          toast({ title: "Unsupported File Type", description: "Please upload a CSV or Excel (XLS, XLSX) file.", variant: "destructive" });
          setIsLoading(false);
          return;
        }
        
        processParsedData(rawData);

      } catch (error) {
        console.error("Error parsing file:", error);
        toast({ title: "Error Parsing File", description: "Could not parse the file. Ensure it is a valid CSV or Excel file.", variant: "destructive" });
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Error parsing file ${selectedFile.name}: ${ (error as Error).message}`, 'failure');
      } finally {
        setIsLoading(false);
      }
    };

    if (selectedFile.name.endsWith('.csv')) {
      reader.readAsText(selectedFile);
    } else {
      reader.readAsArrayBuffer(selectedFile);
    }
  };

  const processParsedData = (rawData: any[]) => {
    const dataToImport: ParsedItem[] = rawData.map(row => {
      const mappedRow: ParsedItem = { _originalRow: row, _importErrors: [] };
      for (const fileHeader in HEADER_MAPPING) {
        if (Object.prototype.hasOwnProperty.call(row, fileHeader)) {
          const appKey = HEADER_MAPPING[fileHeader];
          let value: any = row[fileHeader];

          // Coercion and basic validation
          if (appKey === 'quantity' || appKey === 'reorderPoint') {
            const numValue = Number(value);
            if (isNaN(numValue) || numValue < 0) {
              mappedRow._importErrors?.push(`${fileHeader} must be a non-negative number.`);
              value = 0; // default or skip
            } else {
              value = Math.floor(numValue); // Ensure integer
            }
          } else if (typeof value === 'number') { // Ensure other values are strings if they came as numbers
            value = String(value);
          } else if (value === null || value === undefined) {
            value = "";
          }
          
          (mappedRow as any)[appKey] = value;
        }
      }
      return mappedRow;
    });
    setParsedData(dataToImport);
  };


  const handleImportConfirm = () => {
    if (parsedData.length === 0) {
      toast({ title: "No Data to Import", description: "Please select and parse a file first.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    let successCount = 0;
    let errorCount = 0;
    const importedItemNames: string[] = [];

    parsedData.forEach((itemData, index) => {
      const importErrors: string[] = [...(itemData._importErrors || [])];
      const finalItemData: Partial<ItemFormValues> = { ...itemData };
      delete finalItemData._originalRow;
      delete finalItemData._importErrors;

      // Check for required fields
      REQUIRED_HEADERS.forEach(headerKey => {
        if (!finalItemData[headerKey] && finalItemData[headerKey] !== 0) { // 0 is valid for quantity/reorderPoint
            importErrors.push(`Missing required field: ${Object.keys(HEADER_MAPPING).find(key => HEADER_MAPPING[key] === headerKey)}`);
        }
      });
      
      // Validate with Zod schema
      const validation = itemFormSchema.safeParse(finalItemData);
      if (!validation.success) {
        validation.error.errors.forEach(err => importErrors.push(`${err.path.join('.')}: ${err.message}`));
      }

      if (importErrors.length > 0) {
        errorCount++;
        setParsedData(prev => prev.map((d, i) => i === index ? { ...d, _importErrors: importErrors } : d));
        return; // Skip this item
      }
      
      const validatedData = validation.data as ItemFormValues;

      // Ensure category, unit, and location exist or add them
      if (validatedData.category && !categories.includes(validatedData.category)) {
        addCategory(validatedData.category);
      }
      if (validatedData.unit && !units.includes(validatedData.unit)) {
        addUnit(validatedData.unit);
      }
      if (validatedData.location && !locations.some(l => l.name === validatedData.location)) {
        // Assuming addLocation from settingsStore adds StorageLocation
        const loc = locations.find(l => l.name === validatedData.location);
        if (!loc) {
            addLocationToStore({ name: validatedData.location, description: `Imported with ${validatedData.name}`});
        }
      }

      // Check for duplicates by name (case-insensitive)
      if (existingItems.some(existing => existing.name.toLowerCase() === validatedData.name.toLowerCase())) {
        setParsedData(prev => prev.map((d, i) => i === index ? { ...d, _importErrors: [...(d._importErrors || []), "Item with this name already exists in inventory."] } : d));
        errorCount++;
        return;
      }

      try {
        addItemToStore(validatedData);
        successCount++;
        importedItemNames.push(validatedData.name);
      } catch (e: any) {
        errorCount++;
        setParsedData(prev => prev.map((d, i) => i === index ? { ...d, _importErrors: [...(d._importErrors || []), `Failed to add: ${e.message}`] } : d));
        logAuditEvent('IMPORT_ITEMS_FAILURE', `Failed to add item "${validatedData.name}" during import: ${e.message}`, 'failure', undefined, undefined, validatedData);
      }
    });

    setIsLoading(false);
    if (successCount > 0) {
      toast({ title: "Import Successful", description: `${successCount} item(s) imported.` });
      logAuditEvent('IMPORT_ITEMS_SUCCESS', `${successCount} items imported. Names: ${importedItemNames.slice(0,5).join(', ')}${importedItemNames.length > 5 ? '...' : ''}`, 'success');
    }
    if (errorCount > 0) {
      toast({ title: "Import Partially Failed", description: `${errorCount} item(s) had errors and were not imported. Check table for details.`, variant: "destructive", duration: 7000 });
       logAuditEvent('IMPORT_ITEMS_PARTIAL_FAILURE', `${errorCount} items failed to import.`, 'failure');
    }
    if (successCount > 0 && errorCount === 0) {
        onCloseDialog(); // Close dialog only if all items were successful or some were successful and others had fixable errors displayed
    }
  };
  
  const onCloseDialog = () => {
    setFile(null);
    setParsedData([]);
    setFileName(null);
    setIsLoading(false);
    onClose();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {if(!open) onCloseDialog()}}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-5xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Inventory Items</DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel file to import items. Expected columns: Name, Category, Quantity, Unit, Reorder Point.
            Optional columns: Description, Location, Supplier. Headers must match exactly.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Input type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={handleFileChange} disabled={isLoading} />
          {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
        </div>

        {isLoading && <p className="text-center text-muted-foreground">Parsing file, please wait...</p>}

        {parsedData.length > 0 && !isLoading && (
          <div className="flex-grow flex flex-col min-h-0">
            <h3 className="text-lg font-semibold mb-2">Reconciliation Preview</h3>
            <p className="text-sm text-muted-foreground mb-2">Review the parsed data. Items with errors will be highlighted and not imported.</p>
            <ScrollArea className="flex-grow border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    {Object.values(HEADER_MAPPING).map(header => <TableHead key={header}>{header.charAt(0).toUpperCase() + header.slice(1)}</TableHead>)}
                    <TableHead>Import Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.map((item, index) => (
                    <TableRow key={index} className={item._importErrors && item._importErrors.length > 0 ? 'bg-destructive/10' : ''}>
                      {(Object.values(HEADER_MAPPING) as (keyof ItemFormValues)[]).map(key => (
                         <TableCell key={key} className="truncate max-w-[150px]">{(item as any)[key] || '-'}</TableCell>
                      ))}
                      <TableCell>
                        {item._importErrors && item._importErrors.length > 0 ? (
                          <Badge variant="destructive">Error</Badge>
                        ) : (
                          <Badge variant="success">Ready</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
            {parsedData.some(item => item._importErrors && item._importErrors.length > 0) && (
                 <ScrollArea className="mt-2 p-2 border rounded-md max-h-32 bg-destructive/5">
                    <p className="text-sm font-semibold text-destructive mb-1">Error Details:</p>
                    {parsedData.map((item, index) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-${index}`} className="text-xs text-destructive mb-1">
                               Row {index + 1} ({item.name || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                 </ScrollArea>
            )}
          </div>
        )}

        <DialogFooter className="pt-4 mt-auto">
          <DialogClose asChild>
            <Button type="button" variant="outline" onClick={onCloseDialog}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleImportConfirm} disabled={isLoading || parsedData.length === 0 || parsedData.every(item => item._importErrors && item._importErrors.length > 0)}>
            {isLoading ? 'Importing...' : `Import ${parsedData.filter(item => !item._importErrors || item._importErrors.length === 0).length} Item(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
