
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
import { useInventoryStore, useFulfillmentStore, useSettingsStore, useRequisitionStore } from '@/lib/store';
import type { FulfillmentImportRowValues } from '@/lib/schemas';
// fulfillmentImportRowSchema is not directly used for validation here, parsing/validation is manual
import * as Papa from 'papaparse';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
// import { logAuditEvent } from '@/lib/audit-logger'; // Audit logging disabled
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, HelpCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Fulfillment, Item, StaffMember, Grade, Requisition, FulfillmentItem } from '@/lib/types';


interface FulfillmentImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedFulfillmentItem = Partial<FulfillmentImportRowValues> & { 
    _originalRow?: any; 
    _importErrors?: string[]; 
    _rowIndex?: number; 
    _resolvedItemId?: string;
    _resolvedRecipientId?: string;
    _resolvedRequisitionId?: string;
    _insufficientStock?: boolean;
};


const MAPPABLE_APP_FIELDS_FULFILLMENT: Array<{ key: keyof FulfillmentImportRowValues; label: string; required: boolean; description?: string }> = [
    { key: 'itemNameOrId', label: 'Item Name or ID', required: true, description: "Name or ID of the item fulfilled." },
    { key: 'quantityIssued', label: 'Quantity Issued', required: true, description: "Number of items issued (must be a whole number)." },
    { key: 'recipientType', label: 'Recipient Type', required: true, description: "'Staff' or 'Grade'." },
    { key: 'recipientNameOrId', label: 'Recipient Name or ID', required: true, description: "Name or ID of the staff/grade receiving items." },
    { key: 'dateIssued', label: 'Date Issued (YYYY-MM-DD)', required: false, description: "Optional. Defaults to today if blank or invalid." },
    { key: 'notes', label: 'Notes', required: false, description: "Optional notes for the fulfillment." },
    { key: 'requisitionRef', label: 'Requisition No./ID', required: false, description: "Optional. Requisition number or ID if linked." },
];

const DEFAULT_FULFILLMENT_HEADER_MAPPING: Record<string, keyof FulfillmentImportRowValues> = {
    'Item Name': 'itemNameOrId',
    'Item ID': 'itemNameOrId',
    'Product': 'itemNameOrId',
    'Quantity': 'quantityIssued',
    'Qty Issued': 'quantityIssued',
    'Issued Quantity': 'quantityIssued',
    'Recipient Type': 'recipientType',
    'Issued To Type': 'recipientType',
    'Recipient': 'recipientNameOrId',
    'Issued To': 'recipientNameOrId',
    'Recipient ID': 'recipientNameOrId',
    'Date': 'dateIssued',
    'Issue Date': 'dateIssued',
    'Date Fulfilled': 'dateIssued',
    'Notes': 'notes',
    'Remarks': 'notes',
    'Reason': 'notes',
    'Requisition No': 'requisitionRef',
    'Requisition ID': 'requisitionRef',
    'Req Ref': 'requisitionRef',
};


export function FulfillmentImportDialog({ isOpen, onClose }: FulfillmentImportDialogProps) {
  const { toast } = useToast();
  const { items: inventoryItems, getItemById: getInventoryItemById, updateItem: updateInventoryItem } = useInventoryStore();
  const { addFulfillment, getFulfillmentsByRequisitionId } = useFulfillmentStore();
  const { staffMembers, grades } = useSettingsStore();
  const { getRequisitionById, updateRequisitionStatus, requisitions } = useRequisitionStore();

  const [file, setFile] = React.useState<File | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [rawParsedRows, setRawParsedRows] = React.useState<any[]>([]);
  const [fileHeaders, setFileHeaders] = React.useState<string[]>([]);
  
  const initialUserColumnMappings = MAPPABLE_APP_FIELDS_FULFILLMENT.reduce((acc, field) => {
    acc[field.key] = null;
    return acc;
  }, {} as Record<keyof FulfillmentImportRowValues, string | null>);

  const [userColumnMappings, setUserColumnMappings] = React.useState<Record<keyof FulfillmentImportRowValues, string | null>>(initialUserColumnMappings);
  
  const [isMappingStep, setIsMappingStep] = React.useState(false);
  const [isPreviewStep, setIsPreviewStep] = React.useState(false);
  const [previewData, setPreviewData] = React.useState<ParsedFulfillmentItem[]>([]);
  
  const [isLoading, setIsLoading] = React.useState(false);
  const [mappingErrors, setMappingErrors] = React.useState<string[]>([]);


  const resetState = () => {
    setFile(null); setFileName(null); setRawParsedRows([]); setFileHeaders([]);
    setUserColumnMappings(initialUserColumnMappings);
    setIsMappingStep(false); setIsPreviewStep(false); setPreviewData([]);
    setIsLoading(false); setMappingErrors([]);
  };

  const onCloseDialog = () => { resetState(); onClose(); };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    resetState(); 
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      if (!selectedFile.name.endsWith('.csv')) {
        toast({ title: "Unsupported File Type", description: "Please upload a CSV file for fulfillments.", variant: "destructive" });
        setFile(null); setFileName(null); event.target.value = ''; return;
      }
      setFile(selectedFile); setFileName(selectedFile.name); parseFile(selectedFile);
    }
  };

  const parseFile = (selectedFile: File) => {
    setIsLoading(true);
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
        MAPPABLE_APP_FIELDS_FULFILLMENT.forEach(appField => {
            const foundHeader = headersFromFile.find(hFileHeader => 
                hFileHeader && hFileHeader.trim() !== "" && 
                (DEFAULT_FULFILLMENT_HEADER_MAPPING[hFileHeader.trim()] === appField.key || 
                hFileHeader.trim().toLowerCase() === appField.label.toLowerCase() || 
                hFileHeader.trim().toLowerCase() === appField.key.toLowerCase())
            );
            if (foundHeader) newMappings[appField.key] = foundHeader;
        });
        setUserColumnMappings(newMappings);
        setIsMappingStep(true);
      } catch (error) {
        toast({ title: "Error Parsing File", description: (error as Error).message, variant: "destructive" });
        // logAuditEvent('IMPORT_ITEMS_FAILURE', `Error parsing fulfillment CSV ${selectedFile.name}: ${(error as Error).message}`, 'failure'); // Audit logging disabled
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleConfirmMapping = () => {
    const currentMappingErrors: string[] = [];
    MAPPABLE_APP_FIELDS_FULFILLMENT.forEach(appField => {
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

    const dataForPreview: ParsedFulfillmentItem[] = rawParsedRows.map((row, rowIndex) => {
        const mappedRow: ParsedFulfillmentItem = { _originalRow: row, _importErrors: [], _rowIndex: rowIndex };
        MAPPABLE_APP_FIELDS_FULFILLMENT.forEach(appField => {
            const fileHeader = userColumnMappings[appField.key];
            let value: any = (fileHeader && row && typeof row === 'object' && Object.prototype.hasOwnProperty.call(row, fileHeader)) ? row[fileHeader] : undefined;
            
            if (appField.key === 'quantityIssued') {
                const numValue = Number(value);
                if (isNaN(numValue) || numValue <= 0) {
                    mappedRow._importErrors?.push(`${appField.label} ('${value}') must be a positive number.`);
                    value = 0;
                } else value = Math.floor(numValue);
            } else if (appField.key === 'dateIssued') {
                if (value && String(value).trim()) {
                    const dateValue = new Date(String(value).trim());
                    if (isNaN(dateValue.getTime())) {
                        mappedRow._importErrors?.push(`${appField.label} ('${value}') is not a valid date. Will default to today.`);
                        value = new Date().toISOString(); 
                    } else value = dateValue.toISOString();
                } else value = new Date().toISOString(); // Default to today if blank
            } else if (appField.key === 'recipientType') {
                if (value && (String(value).trim().toLowerCase() === 'staff' || String(value).trim().toLowerCase() === 'grade')) {
                    value = String(value).trim().charAt(0).toUpperCase() + String(value).trim().slice(1).toLowerCase(); // Normalize to Staff or Grade
                } else {
                     mappedRow._importErrors?.push(`${appField.label} ('${value}') must be 'Staff' or 'Grade'.`);
                }
            } else if (value === null || value === undefined) {
                 value = "";
            } else {
                value = String(value).trim();
            }
            (mappedRow as any)[appField.key] = value;
        });

        // Resolve Item
        const itemRef = mappedRow.itemNameOrId;
        let inventoryItem: Item | undefined = undefined;
        if (itemRef) {
            inventoryItem = getInventoryItemById(itemRef) || inventoryItems.find(i => i.name.toLowerCase() === itemRef.toLowerCase());
        }
        if (!inventoryItem) mappedRow._importErrors?.push(`Item "${itemRef}" not found in inventory.`);
        else mappedRow._resolvedItemId = inventoryItem.id;
        
        // Resolve Recipient
        const recipientType = mappedRow.recipientType;
        const recipientRef = mappedRow.recipientNameOrId;
        let recipient: StaffMember | Grade | undefined = undefined;
        if (recipientType && recipientRef && (recipientType === 'Staff' || recipientType === 'Grade')) {
            if (recipientType === 'Staff') recipient = staffMembers.find(s => s.id === recipientRef || s.name.toLowerCase() === recipientRef.toLowerCase());
            else if (recipientType === 'Grade') recipient = grades.find(g => g.id === recipientRef || g.name.toLowerCase() === recipientRef.toLowerCase());
        }
        if (!recipient && recipientType && recipientRef && (recipientType === 'Staff' || recipientType === 'Grade')) mappedRow._importErrors?.push(`${recipientType} "${recipientRef}" not found.`);
        else if (recipient) mappedRow._resolvedRecipientId = recipient.id;

        // Resolve Requisition (optional)
        const reqRef = mappedRow.requisitionRef;
        let requisition: Requisition | undefined = undefined;
        if (reqRef) {
            requisition = getRequisitionById(reqRef) || requisitions.find(r => r.requisitionNumber === reqRef);
            if (!requisition) mappedRow._importErrors?.push(`Requisition "${reqRef}" not found.`);
            else mappedRow._resolvedRequisitionId = requisition.id;
        }

        // Check Stock (if item resolved)
        if (inventoryItem && mappedRow.quantityIssued && inventoryItem.quantity < mappedRow.quantityIssued) {
            mappedRow._importErrors?.push(`Insufficient stock for ${inventoryItem.name}. Available: ${inventoryItem.quantity}, Requested: ${mappedRow.quantityIssued}.`);
            mappedRow._insufficientStock = true;
        }
        return mappedRow;
    });
    
    setPreviewData(dataForPreview);
    setIsMappingStep(false);
    setIsPreviewStep(true);
  };

  const handleImportConfirm = () => {
    if (previewData.length === 0) { toast({ title: "No Data to Import", variant: "destructive" }); return; }
    setIsLoading(true);
    let successCount = 0, errorCount = 0;
    const fulfillmentsToAdd: Array<Omit<Fulfillment, 'id' | 'dateIssued' | 'lastUpdated'> & { dateIssuedValue?: Date }> = [];
    // Store inventory updates temporarily to apply them after all fulfillments are potentially processed
    const inventoryUpdatesToApply: Map<string, number> = new Map(); // itemId -> quantityToDecrement

    previewData.forEach(itemData => {
        if (itemData._importErrors && itemData._importErrors.length > 0) { errorCount++; return; }
        if (!itemData._resolvedItemId || !itemData._resolvedRecipientId || !itemData.quantityIssued || !itemData.recipientType ) { errorCount++; return; }

        const inventoryItem = getInventoryItemById(itemData._resolvedItemId);
        if (!inventoryItem) { errorCount++; return;} 

        const recipient = itemData.recipientType === 'Staff' ? staffMembers.find(s=>s.id === itemData._resolvedRecipientId) : grades.find(g=>g.id === itemData._resolvedRecipientId);
        if(!recipient) { errorCount++; return; }

        // Stage the fulfillment and inventory update
        fulfillmentsToAdd.push({
            items: [{ itemId: itemData._resolvedItemId, itemName: inventoryItem.name, quantityIssued: itemData.quantityIssued }],
            issuedTo: { id: recipient.id, name: recipient.name, type: itemData.recipientType as 'Staff' | 'Grade' },
            issuedBy: "Imported Data",
            type: itemData._resolvedRequisitionId ? 'Requisition' : 'Impromptu',
            requisitionId: itemData._resolvedRequisitionId,
            notes: itemData.notes,
            dateIssuedValue: itemData.dateIssued ? new Date(itemData.dateIssued) : new Date(),
        });
        
        const currentDecrement = inventoryUpdatesToApply.get(itemData._resolvedItemId) || 0;
        inventoryUpdatesToApply.set(itemData._resolvedItemId, currentDecrement + itemData.quantityIssued);
        
        successCount++; // Count as success for now, actual store update will happen below
    });
    
    // Apply changes to store
    fulfillmentsToAdd.forEach(fData => {
        const {dateIssuedValue, ...restOfFulfillment} = fData;
        try {
            addFulfillment(restOfFulfillment, dateIssuedValue);
            // Update requisition status if this fulfillment is linked
            if (restOfFulfillment.requisitionId) {
                const requisition = getRequisitionById(restOfFulfillment.requisitionId);
                if (requisition) {
                    const allFulfillmentsForThisReq = getFulfillmentsByRequisitionId(restOfFulfillment.requisitionId);
                    let allItemsInReqFullyFulfilled = true;
                    let atLeastOneItemInReqHasSomeFulfillment = false;

                    for (const reqItem of requisition.items) {
                        const totalIssuedForThisReqItem = allFulfillmentsForThisReq
                            .flatMap(ful => Array.isArray(ful.items) ? ful.items : [])
                            .filter(fi => (reqItem.itemId && fi.itemId === reqItem.itemId) || (!reqItem.itemId && fi.itemName === reqItem.itemName))
                            .reduce((sum, fi) => sum + fi.quantityIssued, 0);
                        
                        if (totalIssuedForThisReqItem < reqItem.quantityRequested) {
                            allItemsInReqFullyFulfilled = false;
                        }
                        if (totalIssuedForThisReqItem > 0) {
                            atLeastOneItemInReqHasSomeFulfillment = true;
                        }
                    }
                    if (allItemsInReqFullyFulfilled) {
                        if (requisition.status !== 'Issued') updateRequisitionStatus(restOfFulfillment.requisitionId, 'Issued');
                    } else if (atLeastOneItemInReqHasSomeFulfillment) {
                        if (requisition.status !== 'Partially Issued') updateRequisitionStatus(restOfFulfillment.requisitionId, 'Partially Issued');
                    }
                }
            }
        } catch(e){
            // This specific fulfillment failed, reduce success count if needed, or handle differently
            console.error("Error adding fulfillment during import:", e);
            successCount--; errorCount++; 
        }
    });

    inventoryUpdatesToApply.forEach((quantityToDecrement, itemId) => {
        const stockItem = getInventoryItemById(itemId);
        if (stockItem) {
            updateInventoryItem(itemId, { quantity: stockItem.quantity - quantityToDecrement });
        }
    });

    setIsLoading(false);
    if (successCount > 0) toast({ title: "Import Processed", description: `${successCount} fulfillment record(s) imported successfully.` });
    if (errorCount > 0) toast({ title: "Import Errors", description: `${errorCount} record(s) had errors and were not imported.`, variant: "destructive", duration: 7000 });
    if (successCount > 0 && errorCount === 0) onCloseDialog();
  };

  const allRequiredFieldsMapped = React.useMemo(() => 
    MAPPABLE_APP_FIELDS_FULFILLMENT.every(appField => !appField.required || !!userColumnMappings[appField.key]), 
  [userColumnMappings]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {if(!open) onCloseDialog()}}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Fulfillment/Issuance Data</DialogTitle>
          <DialogDescription>
            Upload a CSV file with fulfillment records. Map columns, review, and confirm.
          </DialogDescription>
        </DialogHeader>

        {!isMappingStep && !isPreviewStep && (
            <div className="grid gap-4 py-4">
            <Label htmlFor="fulfillment-file-upload">Upload CSV File</Label>
            <Input id="fulfillment-file-upload" type="file" accept=".csv" onChange={handleFileChange} disabled={isLoading} />
            {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
            </div>
        )}
        
        {isLoading && <div className="flex justify-center items-center py-10 flex-grow"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing...</p></div>}

        {isMappingStep && !isLoading && fileHeaders.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-4 py-4">
            <h3 className="text-lg font-semibold">Map Fulfillment Columns</h3>
            <p className="text-sm text-muted-foreground">Match your CSV columns to the application fields. * denotes required.</p>
            {mappingErrors.length > 0 && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm space-y-1">
                    {mappingErrors.map((err, i) => <p key={i}><AlertCircle className="inline h-4 w-4 mr-1" />{err}</p>)}
                </div>
            )}
            <ScrollArea className="flex-grow pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {MAPPABLE_APP_FIELDS_FULFILLMENT.map(appField => (
                    <div key={appField.key} className="space-y-1.5">
                    <Label htmlFor={`map-fulfill-${appField.key}`}>
                        {appField.label} {appField.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Select
                        value={userColumnMappings[appField.key] || ""}
                        onValueChange={(value) => setUserColumnMappings(prev => ({ ...prev, [appField.key]: value === "NONE_MAPPABLE_FIELD" ? null : value }))}
                    >
                        <SelectTrigger id={`map-fulfill-${appField.key}`}><SelectValue placeholder="Select column" /></SelectTrigger>
                        <SelectContent>
                        <SelectItem value="NONE_MAPPABLE_FIELD" className="italic text-muted-foreground">-- Do Not Map --</SelectItem>
                        {fileHeaders.map(header => <SelectItem key={header} value={header}>{header}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {appField.description && <p className="text-xs text-muted-foreground">{appField.description}</p>}
                    </div>
                ))}
                </div>
            </ScrollArea>
            <div className="pt-4 flex justify-end">
                <Button onClick={handleConfirmMapping} disabled={!allRequiredFieldsMapped || isLoading}>Next: Preview Data</Button>
            </div>
          </div>
        )}

        {isPreviewStep && !isLoading && previewData.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-2 py-4">
            <h3 className="text-lg font-semibold">Fulfillment Preview</h3>
            <p className="text-sm text-muted-foreground">Review data. Rows with errors (red) or stock issues (yellow) will be skipped.</p>
            <ScrollArea className="flex-grow border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    {MAPPABLE_APP_FIELDS_FULFILLMENT.map(field => <TableHead key={field.key}>{field.label}</TableHead>)}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.map((item, index) => (
                    <TableRow 
                        key={item._rowIndex ?? index} 
                        className={cn(
                            item._importErrors && item._importErrors.length > 0 && !item._insufficientStock && 'bg-destructive/10 hover:bg-destructive/15',
                            item._insufficientStock && 'bg-yellow-100/50 dark:bg-yellow-900/30 hover:bg-yellow-200/50 dark:hover:bg-yellow-800/40'
                        )}
                    >
                      {MAPPABLE_APP_FIELDS_FULFILLMENT.map(appField => (
                         <TableCell key={appField.key} className="truncate max-w-[150px] text-xs">{(item as any)[appField.key] ? (appField.key === 'dateIssued' && (item as any)[appField.key] ? new Date((item as any)[appField.key]).toLocaleDateString() : (item as any)[appField.key]) : '-'}</TableCell>
                      ))}
                      <TableCell>
                        {item._insufficientStock ? (
                             <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600 dark:border-yellow-400 dark:text-yellow-300"><AlertTriangle className="inline h-3 w-3 mr-1"/>Stock Issue</Badge>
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
                    <p className="text-sm font-semibold text-destructive mb-1">Error &amp; Stock Issue Details:</p>
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 10).map((item) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-fulfill-${item._rowIndex}`} className={cn("text-xs mb-0.5", item._insufficientStock ? "text-yellow-700 dark:text-yellow-400" : "text-destructive")}>
                               <span className="font-medium">Row { (item._rowIndex ?? 0) + 2 }</span> ({item.itemNameOrId || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).length > 10 && (
                        <p className="text-xs text-muted-foreground mt-1">...and more issues not shown.</p>
                    )}
                 </ScrollArea>
            )}
            <div className="pt-4 flex justify-end">
                <Button onClick={handleImportConfirm} disabled={isLoading || previewData.length === 0 || previewData.every(item => (item._importErrors && item._importErrors.length > 0))}>
                    {isLoading ? 'Importing...' : `Confirm Import (${previewData.filter(item => (!item._importErrors || item._importErrors.length === 0)).length} valid)`}
                </Button>
            </div>
          </div>
        )}
         {isPreviewStep && !isLoading && previewData.length === 0 && (
            <div className="py-10 text-center text-muted-foreground flex-grow">
                <p>No data rows to import. Check file or mappings.</p>
            </div>
        )}

        <DialogFooter className={cn("pt-4 mt-auto", (isMappingStep || isPreviewStep) && "hidden sm:flex" )}>
          <DialogClose asChild><Button type="button" variant="outline" onClick={onCloseDialog}>Cancel</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

