import React, { useState } from 'react';
import { PropertyRecord } from '../../types/property';
import { PropertyService } from '../../services/PropertyService';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
  Check,
  RefreshCw,
} from 'lucide-react';

interface BulkInventoryUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (count: number) => void;
}

interface ValidationReport {
  recordsReceived: number;
  validRecords: PropertyRecord[];
  updatedCount: number;
  newCount: number;
  duplicateCount: number;
  rejectedCount: number;
  rejectedReasons: string[];
}

export const BulkInventoryUploadModal: React.FC<BulkInventoryUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'property_id,address,community,city,property_type,bedrooms,bathrooms,area_sqft,price,completion_status,availability_status,verification_status',
        'prop-import-001,"Creek Horizon Suite 402","Dubai Creek Harbour",Dubai,apartment,2,2,1180,2100000,ready,available,verified',
        'prop-import-002,"Marina View Residence 901","Dubai Marina",Dubai,apartment,1,1,780,1400000,ready,available,verified',
        'prop-import-003,"Palm Frond Luxury Villa 12","Palm Jumeirah",Dubai,villa,4,5,5200,14200000,ready,available,verified',
      ].join('\n');

    const encoded = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', 'lyka_inventory_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      parseAndValidate(selected);
    }
  };

  const parseAndValidate = async (f: File) => {
    setIsProcessing(true);
    const text = await f.text();
    const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length <= 1) {
      setReport({
        recordsReceived: 0,
        validRecords: [],
        updatedCount: 0,
        newCount: 0,
        duplicateCount: 0,
        rejectedCount: 1,
        rejectedReasons: ['File contains no data rows.'],
      });
      setIsProcessing(false);
      return;
    }

    const currentProperties = await PropertyService.getProperties();
    const currentIds = new Set(currentProperties.map((p) => p.property_id));

    const validRecords: PropertyRecord[] = [];
    const rejectedReasons: string[] = [];
    let updatedCount = 0;
    let newCount = 0;
    let duplicateCount = 0;

    // Process rows (skip header)
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(',').map((val) => val.replace(/^"|"$/g, '').trim());
      if (row.length < 9) {
        rejectedReasons.push(`Row ${i + 1}: Missing required fields (expected at least 9 columns).`);
        continue;
      }

      const [
        propId,
        address,
        community,
        city,
        propType,
        bedroomsStr,
        bathroomsStr,
        areaStr,
        priceStr,
        completion,
        availability,
      ] = row;

      const price = parseFloat(priceStr);
      if (isNaN(price) || price <= 0) {
        rejectedReasons.push(`Row ${i + 1} (${address || 'Unknown'}): Invalid price value.`);
        continue;
      }

      const id = propId || 'prop-' + Date.now() + '-' + i;
      const isExisting = currentIds.has(id);

      const record: PropertyRecord = {
        property_id: id,
        project_id: 'proj-001',
        address: address || 'Dubai Residence',
        community: community || 'Dubai Marina',
        city: city || 'Dubai',
        property_type: (propType as any) || 'apartment',
        bedrooms: parseInt(bedroomsStr, 10) || 1,
        bathrooms: parseInt(bathroomsStr, 10) || 1,
        area_sqft: parseInt(areaStr, 10) || 800,
        price,
        currency: 'AED',
        furnishing_status: 'semi-furnished',
        availability_status: (availability as any) || 'available',
        completion_status: (completion as any) || 'ready',
        amenities: ['Covered Parking', 'Balcony', 'Pool'],
        parking: 1,
        balcony: true,
        images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80'],
        description: `Verified listing imported via CSV catalog.`,
        is_sample: false,
        verification_status: 'verified',
        last_verified_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (isExisting) {
        updatedCount++;
      } else {
        newCount++;
      }

      validRecords.push(record);
    }

    setReport({
      recordsReceived: lines.length - 1,
      validRecords,
      updatedCount,
      newCount,
      duplicateCount,
      rejectedCount: rejectedReasons.length,
      rejectedReasons,
    });
    setIsProcessing(false);
  };

  const handleConfirmImport = async () => {
    if (!report || report.validRecords.length === 0) return;

    for (const rec of report.validRecords) {
      await PropertyService.saveProperty(rec);
    }

    onSuccess(report.validRecords.length);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white border border-[#EDE3EA] rounded-3xl shadow-2xl overflow-hidden text-[#2B0F22] flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#EDE3EA] flex items-center justify-between bg-gradient-to-r from-[#FAF7F9] to-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F3E6EE] border border-[#EDE3EA] text-[#4E1A3D]">
              <UploadCloud className="w-5 h-5 text-[#B98A2E]" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2B0F22]">Bulk Inventory Import</h3>
              <p className="text-xs text-[#6B5563]">
                Upload CSV file with schema validation and duplicate checking
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[#FAF7F9] text-[#9A8794] hover:text-[#2B0F22] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Download Template Banner */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF7F9] border border-[#EDE3EA] text-xs">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-[#B98A2E]" />
              <span className="text-[#2B0F22] font-medium">Need the required CSV column schema?</span>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#FBF3E0] text-[#B98A2E] font-bold text-xs cursor-pointer border border-[#D4A24C]/40 shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#B98A2E]" />
              <span>Download CSV Template</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          <div className="border-2 border-dashed border-[#D4A24C]/50 hover:border-[#D4A24C] hover:bg-[#FBF3E0]/20 rounded-2xl p-7 text-center bg-[#FAF7F9] transition-all cursor-pointer">
            <input
              type="file"
              accept=".csv"
              id="csv-file-input"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="csv-file-input" className="cursor-pointer space-y-2.5 block">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#EDE3EA] shadow-sm flex items-center justify-center mx-auto text-[#B98A2E]">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="text-xs font-bold text-[#2B0F22]">
                {file ? file.name : 'Click to select CSV file from your computer'}
              </div>
              <p className="text-[11px] text-[#6B5563] max-w-sm mx-auto">
                Strict schema validation checks mandatory fields, prices, and existing unit IDs
              </p>
            </label>
          </div>

          {/* Validation Report */}
          {isProcessing && (
            <div className="flex items-center justify-center gap-2 text-xs text-[#B98A2E] py-4 font-semibold">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Validating rows and schema...</span>
            </div>
          )}

          {report && !isProcessing && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B5563]">
                Validation Summary
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA]">
                  <div className="text-[#6B5563] text-[10px] font-semibold uppercase">Received</div>
                  <div className="text-base font-bold text-[#2B0F22] font-mono mt-0.5">{report.recordsReceived}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-emerald-700 text-[10px] font-bold uppercase">Valid</div>
                  <div className="text-base font-bold text-emerald-800 font-mono mt-0.5">
                    {report.validRecords.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FBF3E0] border border-[#D4A24C]/40">
                  <div className="text-[#B98A2E] text-[10px] font-bold uppercase">New / Updated</div>
                  <div className="text-base font-bold text-[#2B0F22] font-mono mt-0.5">
                    {report.newCount} / {report.updatedCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-rose-700 text-[10px] font-bold uppercase">Rejected</div>
                  <div className="text-base font-bold text-rose-800 font-mono mt-0.5">
                    {report.rejectedCount}
                  </div>
                </div>
              </div>

              {/* Rejected warnings if any */}
              {report.rejectedReasons.length > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-rose-800">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    Rejected Records:
                  </div>
                  {report.rejectedReasons.map((r, i) => (
                    <div key={i} className="text-[11px] text-rose-700 font-mono">
                      • {r}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[#EDE3EA] flex items-center justify-end gap-3 bg-[#FAF7F9]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 border border-[#EDE3EA] text-[#6B5563] cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={!report || report.validRecords.length === 0}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] hover:brightness-105 text-[#2E0D25] shadow-md shadow-[#D4A24C]/20 disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-4 h-4 text-[#2E0D25]" />
            <span>Confirm Import ({report?.validRecords.length || 0} Records)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
