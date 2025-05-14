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
import { useInventoryStore, useRequisitionStore, useSettingsStore } from '@/lib/store';
import type { RequisitionImportRowValues } from '@/lib/schemas';
// requisitionImportRowSchema is not directly used for validation here, parsing/validation is manual
import * as Papa from 'papaparse';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger'; // Audit logging disabled
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, HelpCircle, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Item, StaffMember, Grade, RequisitionItem } from '@/lib/types';


interface RequisitionImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ParsedRequisitionItem = Partial<RequisitionImportRowValues> & { 
    _originalRow?: any; 
    _importErrors?: string[]; 
    _rowIndex?: number; 
    _resolvedItemId?: string; // For existing items
    _resolvedRequesterId?: string;
};


const MAPPABLE_APP_FIELDS_REQUISITION: Array<{ key: keyof RequisitionImportRowValues; label: string; required: boolean; description?: string }> = [
    { key: 'requesterType', label: 'Requester Type', required: true, description: "'Staff' or 'Grade'." },
    { key: 'requesterNameOrId', label: 'Requester Name or ID', required: true, description: "Name or ID of the staff/grade requesting items." },
    { key: 'itemNameOrId', label: 'Item Name or ID', required: true, description: "Name or ID of the item requested. If name is new, item will be treated as new request." },
    { key: 'itemDescription', label: 'Item Description', required: false, description: "Optional. Used if item is new." },
    { key: 'itemUnit', label: 'Item Unit', required: false, description: "Optional. Used if item is new. Will attempt to add if new unit for new item." },
    { key: 'quantityRequested', label: 'Quantity Requested', required: true, description: "Number of items requested (must be a positive whole number)." },
    { key: 'reason', label: 'Reason for Request', required: false, description: "Optional reason for the requisition." },
    { key: 'dateRequested', label: 'Date Requested (YYYY-MM-DD)', required: false, description: "Optional. Defaults to today if blank or invalid." },
];

const DEFAULT_REQUISITION_HEADER_MAPPING: Record<string, keyof RequisitionImportRowValues> = {
    'Requester Type': 'requesterType',
    'Requested By Type': 'requesterType',
    'Requester': 'requesterNameOrId',
    'Requested By': 'requesterNameOrId',
    'Requester ID': 'requesterNameOrId',
    'Teacher Name': 'requesterNameOrId', // Added for teacher name import
    'Item Name': 'itemNameOrId',
    'Item ID': 'itemNameOrId',
    'Product': 'itemNameOrId',
    'Item Description': 'itemDescription',
    'Description': 'itemDescription',
    'Unit': 'itemUnit',
    'Item Unit': 'itemUnit',
    'Quantity': 'quantityRequested',
    'Qty Requested': 'quantityRequested',
    'Requested Quantity': 'quantityRequested',
    'Reason': 'reason',
    'Purpose': 'reason',
    'Date': 'dateRequested',
    'Request Date': 'dateRequested',
    'Date of Request': 'dateRequested',
};


export function RequisitionImportDialog({ isOpen, onClose }: RequisitionImportDialogProps) {
  const { toast } = useToast();
  // const currentUser = useCurrentUserIdentity(); // Audit logging disabled
  const { items: inventoryItems, getItemById: getInventoryItemById } = useInventoryStore();
  const { addRequisition } = useRequisitionStore();
  const { staffMembers, grades, units, addUnit, addStaffMember } = useSettingsStore();

  const [file, setFile] = React.useState<File | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [rawParsedRows, setRawParsedRows] = React.useState<any[]>([]);
  const [fileHeaders, setFileHeaders] = React.useState<string[]>([]);
  
  const initialUserColumnMappings = MAPPABLE_APP_FIELDS_REQUISITION.reduce((acc, field) => {
    acc[field.key] = null;
    return acc;
  }, {} as Record<keyof RequisitionImportRowValues, string | null>);

  const [userColumnMappings, setUserColumnMappings] = React.useState<Record<keyof RequisitionImportRowValues, string | null>>(initialUserColumnMappings);
  
  const [isMappingStep, setIsMappingStep] = React.useState(false);
  const [isPreviewStep, setIsPreviewStep] = React.useState(false);
  const [previewData, setPreviewData] = React.useState<ParsedRequisitionItem[]>([]);
  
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
        toast({ title: "Unsupported File Type", description: "Please upload a CSV file for requisitions.", variant: "destructive" });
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
        MAPPABLE_APP_FIELDS_REQUISITION.forEach(appField => {
            const foundHeader = headersFromFile.find(hFileHeader => 
                hFileHeader && hFileHeader.trim() !== "" && 
                (DEFAULT_REQUISITION_HEADER_MAPPING[hFileHeader.trim()] === appField.key || 
                hFileHeader.trim().toLowerCase() === appField.label.toLowerCase() || 
                hFileHeader.trim().toLowerCase() === appField.key.toLowerCase())
            );
            if (foundHeader) newMappings[appField.key] = foundHeader;
        });
        setUserColumnMappings(newMappings);
        setIsMappingStep(true);
      } catch (error) {
        toast({ title: "Error Parsing File", description: (error as Error).message, variant: "destructive" });
        // logAuditEvent({action: 'CREATE_REQUISITION_FAILURE', details: `Error parsing requisition CSV ${selectedFile.name}: ${(error as Error).message}`, status: 'failure', userContext: currentUser}); // Audit logging disabled
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleConfirmMapping = () => {
    const currentMappingErrors: string[] = [];
    MAPPABLE_APP_FIELDS_REQUISITION.forEach(appField => {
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

    const dataForPreview: ParsedRequisitionItem[] = rawParsedRows.map((row, rowIndex) => {
        const mappedRow: ParsedRequisitionItem = { _originalRow: row, _importErrors: [], _rowIndex: rowIndex };
        MAPPABLE_APP_FIELDS_REQUISITION.forEach(appField => {
            const fileHeader = userColumnMappings[appField.key];
            let value: any = (fileHeader && row && typeof row === 'object' && Object.prototype.hasOwnProperty.call(row, fileHeader)) ? row[fileHeader] : undefined;
            
            if (appField.key === 'quantityRequested') {
                const numValue = Number(value);
                if (isNaN(numValue) || numValue <= 0) {
                    mappedRow._importErrors?.push(`${appField.label} ('${value}') must be a positive number.`);
                    value = 0; // Set to 0 to avoid NaN issues, row will be marked as error
                } else value = Math.floor(numValue);
            } else if (appField.key === 'dateRequested') {
                if (value && String(value).trim()) {
                    const dateValue = new Date(String(value).trim());
                    if (isNaN(dateValue.getTime())) {
                        mappedRow._importErrors?.push(`${appField.label} ('${value}') is not a valid date. Will default to today.`);
                        value = new Date().toISOString(); 
                    } else value = dateValue.toISOString();
                } else value = new Date().toISOString(); 
            } else if (appField.key === 'requesterType') {
                if (value && (String(value).trim().toLowerCase() === 'staff' || String(value).trim().toLowerCase() === 'grade')) {
                    value = String(value).trim().charAt(0).toUpperCase() + String(value).trim().slice(1).toLowerCase(); 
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
        if (inventoryItem) {
            mappedRow._resolvedItemId = inventoryItem.id;
            if (!mappedRow.itemNameOrId) mappedRow.itemNameOrId = inventoryItem.name; 
            if (!mappedRow.itemDescription) mappedRow.itemDescription = inventoryItem.description || "";
            if (!mappedRow.itemUnit) mappedRow.itemUnit = inventoryItem.unit || "";
        } else if (!itemRef || String(itemRef).trim() === "") {
             mappedRow._importErrors?.push(`Item Name/ID is required.`);
        }
        
        // Resolve Requester (but don't error yet if not found, will handle in import confirm)
        const requesterType = mappedRow.requesterType;
        const requesterRef = mappedRow.requesterNameOrId;
        let requester: StaffMember | Grade | undefined = undefined;
        if (requesterType && requesterRef && (requesterType === 'Staff' || requesterType === 'Grade')) {
            if (requesterType === 'Staff') requester = staffMembers.find(s => s.id === requesterRef || s.name.toLowerCase() === requesterRef.toLowerCase());
            else if (requesterType === 'Grade') requester = grades.find(g => g.id === requesterRef || g.name.toLowerCase() === requesterRef.toLowerCase());
        }
        if (requester) {
            mappedRow._resolvedRequesterId = requester.id;
        } else if (requesterType && requesterRef && (requesterType === 'Staff' || requesterType === 'Grade')) {
            // Don't push error here, will attempt to add staff in next step
            // mappedRow._importErrors?.push(`${requesterType} "${requesterRef}" not found. Will attempt to add if Staff.`);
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
    let requisitionsCreatedCount = 0;
    let itemsInRequisitionsCount = 0;
    let errorRowCount = 0;
    
    const requisitionsByRequester: Record<string, {
        requestedBy: { id: string; name: string; type: 'Staff' | 'Grade' };
        items: RequisitionItem[];
        reason?: string;
        dateRequested?: Date;
    }> = {};

    const newlyAddedStaffMap = new Map<string, string>(); // name -> id

    // First pass to create new staff members
    const processedPreviewData = previewData.map(itemData => {
      const updatedItemData = { ...itemData, _importErrors: [...(itemData._importErrors || [])] }; // Clone errors array

      if (updatedItemData.requesterType === 'Staff' && !updatedItemData._resolvedRequesterId && updatedItemData.requesterNameOrId) {
        if (newlyAddedStaffMap.has(updatedItemData.requesterNameOrId.toLowerCase())) {
          updatedItemData._resolvedRequesterId = newlyAddedStaffMap.get(updatedItemData.requesterNameOrId.toLowerCase());
        } else {
          const staffAddResult = addStaffMember({ 
            name: updatedItemData.requesterNameOrId, 
            role: 'Staff' // Default role for imported staff
          });
          if (staffAddResult.success && staffAddResult.data) {
            updatedItemData._resolvedRequesterId = staffAddResult.data.id;
            newlyAddedStaffMap.set(updatedItemData.requesterNameOrId.toLowerCase(), staffAddResult.data.id);
            // Remove "not found" error if it was related to this staff member
            updatedItemData._importErrors = updatedItemData._importErrors.filter(e => !e.includes(`Staff "${updatedItemData.requesterNameOrId}" not found`));
          } else {
            if (!updatedItemData._importErrors.some(e => e.includes("Failed to add new staff"))) {
              updatedItemData._importErrors.push(`Failed to add new staff "${updatedItemData.requesterNameOrId}": ${staffAddResult.message}`);
            }
          }
        }
      }
      return updatedItemData;
    });


    // Main processing pass
    processedPreviewData.forEach(itemData => {
        if (itemData._importErrors && itemData._importErrors.length > 0) { errorRowCount++; return; }
        if (!itemData._resolvedRequesterId || !itemData.requesterType || !itemData.itemNameOrId || !itemData.quantityRequested) {
            errorRowCount++;
            return;
        }
        
        const requester = itemData.requesterType === 'Staff' 
            ? staffMembers.find(s=>s.id === itemData._resolvedRequesterId) || useSettingsStore.getState().getStaffMemberById(itemData._resolvedRequesterId) // Check store again in case it was just added
            : grades.find(g=>g.id === itemData._resolvedRequesterId);
        
        if(!requester) { 
            errorRowCount++; 
            return; 
        }

        const requesterKey = `${itemData.requesterType}-${itemData._resolvedRequesterId}`;
        if (!requisitionsByRequester[requesterKey]) {
            requisitionsByRequester[requesterKey] = {
                requestedBy: { id: requester.id, name: requester.name, type: itemData.requesterType as 'Staff' | 'Grade' },
                items: [],
                reason: itemData.reason || "Imported Requisition", 
                dateRequested: itemData.dateRequested ? new Date(itemData.dateRequested) : new Date(),
            };
        }
        
        if (!itemData._resolvedItemId && itemData.itemUnit) { 
            const unitExists = units.some(u => u.toLowerCase() === itemData.itemUnit!.toLowerCase());
            if (!unitExists) {
                const unitAddResult = addUnit(itemData.itemUnit!);
                if (!unitAddResult.success && !(unitAddResult.message && unitAddResult.message.toLowerCase().includes("already exist")) ) {
                    toast({ title: "Unit Creation Issue", description: `Could not add new unit "${itemData.itemUnit}" from import: ${unitAddResult.message}`, variant: "destructive"});
                }
            }
        }
        
        requisitionsByRequester[requesterKey].items.push({
            itemId: itemData._resolvedItemId, 
            itemName: itemData.itemNameOrId, 
            itemDescription: itemData.itemDescription,
            itemUnit: itemData.itemUnit,
            quantityRequested: itemData.quantityRequested,
        });
        itemsInRequisitionsCount++;
    });
    
    Object.values(requisitionsByRequester).forEach(reqData => {
        try {
            if (reqData.items.length === 0) { // Ensure there are items before trying to add
                // logAuditEvent({action:'CREATE_REQUISITION_FAILURE', details:`Skipped import for ${reqData.requestedBy.name}: No valid items.`, status: 'info', userContext: currentUser}); // Audit logging disabled
                return; 
            }
            const newReq = addRequisition(reqData); 
            // logAuditEvent({action:'CREATE_REQUISITION', details:`Imported requisition ${newReq.requisitionNumber} for ${reqData.requestedBy.name} with ${reqData.items.length} item types.`, status: 'success', userContext: currentUser, targetId: newReq.id}); // Audit logging disabled
            requisitionsCreatedCount++;
        } catch(e: any) {
            errorRowCount++; 
            // logAuditEvent({action:'CREATE_REQUISITION_FAILURE', details:`Failed to import requisition for ${reqData.requestedBy.name}: ${e.message}`, status: 'failure', userContext: currentUser}); // Audit logging disabled
            toast({title: "Requisition Creation Error", description: `Failed to create requisition for ${reqData.requestedBy.name}: ${e.message}`, variant: "destructive"});
        }
    });

    setIsLoading(false);
    if (requisitionsCreatedCount > 0) toast({ title: "Import Processed", description: `${requisitionsCreatedCount} requisition(s) created successfully, containing a total of ${itemsInRequisitionsCount} item line(s).` });
    if (errorRowCount > 0) toast({ title: "Import Errors", description: `${errorRowCount} record(s)/requisition(s) had errors and were not imported.`, variant: "destructive", duration: 7000 });
    if (requisitionsCreatedCount > 0 && errorRowCount === 0) onCloseDialog();
    else if (requisitionsCreatedCount === 0 && errorRowCount === 0 && previewData.length > 0) {
         toast({ title: "No Requisitions Created", description: `No requisitions were created. ${previewData.length} rows were processed but might have resulted in no valid requisitions after filtering.`, variant: "default", duration: 7000 });
    } else if (previewData.length === 0) {
        toast({ title: "No Data", description: "The file had no data rows to import after headers.", variant: "destructive" });
    }
  };

  const allRequiredFieldsMapped = React.useMemo(() => 
    MAPPABLE_APP_FIELDS_REQUISITION.every(appField => !appField.required || !!userColumnMappings[appField.key]), 
  [userColumnMappings]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {if(!open) onCloseDialog()}}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Requisition Data</DialogTitle>
          <DialogDescription>
            Upload a CSV file with requisition line items. Map columns, review, and confirm. Requisitions will be grouped by requester.
          </DialogDescription>
        </DialogHeader>

        {!isMappingStep && !isPreviewStep && (
            <div className="grid gap-4 py-4">
            <Label htmlFor="requisition-file-upload">Upload CSV File</Label>
            <Input id="requisition-file-upload" type="file" accept=".csv" onChange={handleFileChange} disabled={isLoading} />
            {fileName && <p className="text-sm text-muted-foreground">Selected file: {fileName}</p>}
            </div>
        )}
        
        {isLoading && <div className="flex justify-center items-center py-10 flex-grow"><HelpCircle className="animate-spin h-8 w-8 text-primary mr-2" /> <p>Processing...</p></div>}

        {isMappingStep && !isLoading && fileHeaders.length > 0 && (
          <div className="flex-grow flex flex-col min-h-0 space-y-4 py-4">
            <h3 className="text-lg font-semibold">Map Requisition Columns</h3>
            <p className="text-sm text-muted-foreground">Match your CSV columns to the application fields. * denotes required.</p>
            {mappingErrors.length > 0 && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm space-y-1">
                    {mappingErrors.map((err, i) => <p key={i}><AlertCircle className="inline h-4 w-4 mr-1" />{err}</p>)}
                </div>
            )}
            <ScrollArea className="flex-grow pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {MAPPABLE_APP_FIELDS_REQUISITION.map(appField => (
                    <div key={appField.key} className="space-y-1.5">
                    <Label htmlFor={`map-req-${appField.key}`}>
                        {appField.label} {appField.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Select
                        value={userColumnMappings[appField.key] || ""}
                        onValueChange={(value) => setUserColumnMappings(prev => ({ ...prev, [appField.key]: value === "NONE_MAPPABLE_FIELD" ? null : value }))}
                    >
                        <SelectTrigger id={`map-req-${appField.key}`}><SelectValue placeholder="Select column" /></SelectTrigger>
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
            <h3 className="text-lg font-semibold">Requisition Data Preview</h3>
            <p className="text-sm text-muted-foreground">Review data. Rows with errors (red) will be skipped.</p>
            <ScrollArea className="flex-grow border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    {MAPPABLE_APP_FIELDS_REQUISITION.map(field => <TableHead key={field.key}>{field.label}</TableHead>)}
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.map((item, index) => (
                    <TableRow 
                        key={item._rowIndex ?? index} 
                        className={cn(item._importErrors && item._importErrors.length > 0 && 'bg-destructive/10 hover:bg-destructive/15')}
                    >
                      {MAPPABLE_APP_FIELDS_REQUISITION.map(appField => (
                         <TableCell key={appField.key} className="truncate max-w-[150px] text-xs">
                            {(item as any)[appField.key] ? (appField.key === 'dateRequested' && (item as any)[appField.key] ? new Date((item as any)[appField.key]).toLocaleDateString() : (item as any)[appField.key]) : '-'}
                         </TableCell>
                      ))}
                      <TableCell>
                        {item._importErrors && item._importErrors.length > 0 ? (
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
                    <p className="text-sm font-semibold text-destructive mb-1">Error Details:</p>
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).slice(0, 10).map((item) => (
                       item._importErrors && item._importErrors.length > 0 && (
                           <div key={`err-req-${item._rowIndex}`} className="text-xs mb-0.5 text-destructive">
                               <span className="font-medium">Row { (item._rowIndex ?? 0) + 2 }</span> ({item.itemNameOrId || 'Unknown Item'}): {item._importErrors.join(', ')}
                           </div>
                       )
                    ))}
                    {previewData.filter(item => item._importErrors && item._importErrors.length > 0).length > 10 && (
                        <p className="text-xs text-muted-foreground mt-1">...and more errors not shown.</p>
                    )}
                 </ScrollArea>
            )}
            <div className="pt-4 flex justify-end">
                <Button onClick={handleImportConfirm} disabled={isLoading || previewData.length === 0 || previewData.every(item => (item._importErrors && item._importErrors.length > 0))}>
                    {isLoading ? 'Importing...' : `Confirm Import (${previewData.filter(item => (!item._importErrors || item._importErrors.length === 0)).length} valid rows)`}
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

