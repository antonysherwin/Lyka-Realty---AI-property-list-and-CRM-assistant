import React, { useState } from 'react';
import { X, Upload, FileText, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import { Lead } from '../../types';

interface CsvUploadModalProps {
  onClose: () => void;
  onImportLeads: (leads: Lead[]) => void;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({ onClose, onImportLeads }) => {
  const [csvText, setCsvText] = useState('');
  const [parsedLeads, setParsedLeads] = useState<Lead[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState<'input' | 'preview'>('input');

  const SAMPLE_CSV = `name,phone,email,source,consent,consentDate,optOut,doNotCall,location,budget,propertyInterest,timeline,notes
Hamdan Al-Nuaimi,+971 50 223 9988,hamdan.n@fictional-domain.ae,PropertyFinder Campaign,true,2026-10-04,false,false,Downtown Dubai,AED 2.5M,2-bed apartment,Within 1 month,Looking for turnkey unit
Mariam Al-Kaabi,+971 55 776 1234,mariam.k@fictional-domain.ae,Bayut Inbound,true,2026-10-03,false,false,Dubai Hills,AED 3.8M,Townhouse,Within 3 months,Relocation
Untrusted Inbound,+971 52 999 0000,,Web Scraper,false,,false,false,,,No consent record,None,Blocked lead test
Opted Out Contact,+971 56 111 4455,test@example.ae,Direct Lead,true,2026-10-01,true,false,Dubai Marina,AED 1.5M,Studio,Immediate,Opted out previously`;

  const parseCsv = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      setValidationErrors(['CSV must contain at least a header row and 1 data row.']);
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const leads: Lead[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] || '';
      });

      // Validation
      const name = row['name'] || '';
      const phone = row['phone'] || '';
      const source = row['source'] || '';
      const consentStr = (row['consent'] || '').toLowerCase();
      const consent = consentStr === 'true' || consentStr === '1' || consentStr === 'yes';
      const optOut = (row['optOut'] || '').toLowerCase() === 'true';
      const doNotCall = (row['doNotCall'] || '').toLowerCase() === 'true';

      if (!name) {
        errors.push(`Row ${i}: Missing required field 'name'`);
        continue;
      }
      if (!phone) {
        errors.push(`Row ${i}: Missing required field 'phone'`);
        continue;
      }
      if (!source) {
        errors.push(`Row ${i} (${name}): Blocked - Missing consent source`);
      }
      if (!consent) {
        errors.push(`Row ${i} (${name}): Blocked - Prior express consent is false/missing`);
      }
      if (optOut) {
        errors.push(`Row ${i} (${name}): Blocked - Lead is Opted Out`);
      }
      if (doNotCall) {
        errors.push(`Row ${i} (${name}): Blocked - Lead is flagged Do Not Call`);
      }

      const isEligible = consent && source && !optOut && !doNotCall;

      leads.push({
        id: 'lead-csv-' + Date.now() + '-' + i,
        name,
        phone,
        email: row['email'] || undefined,
        source: source || 'Unspecified',
        consent,
        consentDate: row['consentDate'] || new Date().toISOString(),
        optOut,
        doNotCall,
        location: row['location'] || 'Undecided',
        budget: row['budget'] || 'Not specified',
        propertyInterest: row['propertyInterest'] || 'Residential Property',
        timeline: row['timeline'] || 'Exploring',
        notes: row['notes'] || 'Imported via CSV',
        status: isEligible ? 'new' : 'blocked',
        priority: isEligible ? 'medium' : 'low',
        retryCount: 0,
        createdAt: new Date().toISOString(),
      });
    }

    setParsedLeads(leads);
    setValidationErrors(errors);
    setActiveStep('preview');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setCsvText(text);
        parseCsv(text);
      };
      reader.readAsText(file);
    }
  };

  const loadSample = () => {
    setCsvText(SAMPLE_CSV);
    parseCsv(SAMPLE_CSV);
  };

  const confirmImport = () => {
    onImportLeads(parsedLeads);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#EDE3EA] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl text-[#2B0F22] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#EDE3EA] flex items-center justify-between bg-[#FAF7F9]">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#FBF3E0] border border-[#E6C27A]/50 flex items-center justify-center text-[#B98A2E] shadow-2xs">
              <Upload className="w-5 h-5 text-[#B98A2E]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2B0F22]">Import Consented Leads CSV</h2>
              <p className="text-xs text-[#6B5563]">
                Required fields: name, phone, source, consent (express consent gate enforced)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#9A8794] hover:text-[#2B0F22] hover:bg-white border border-transparent hover:border-[#EDE3EA] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeStep === 'input' ? (
            <div className="space-y-4">
              {/* File Dropzone */}
              <label className="border-2 border-dashed border-[#DEC9D7] hover:border-[#D4A24C] rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-[#FAF7F9] hover:bg-[#FDFBFC] transition-colors">
                <FileText className="w-8 h-8 text-[#B98A2E]" />
                <span className="text-xs font-bold text-[#2B0F22]">
                  Click to select CSV file from your computer
                </span>
                <span className="text-[11px] text-[#6B5563]">Supports standard UTF-8 CSV</span>
                <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
              </label>

              <div className="flex items-center justify-between">
                <span className="text-xs text-[#6B5563] font-medium">Or paste raw CSV text below:</span>
                <button
                  onClick={loadSample}
                  className="text-xs font-bold text-[#B98A2E] hover:underline cursor-pointer"
                >
                  Load Sample CSV
                </button>
              </div>

              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="name,phone,email,source,consent,consentDate,optOut,doNotCall,location,budget,propertyInterest,timeline,notes..."
                className="w-full h-36 bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-3.5 font-mono text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
              />

              <div className="flex justify-end">
                <button
                  onClick={() => parseCsv(csvText)}
                  disabled={!csvText.trim()}
                  className="staff-btn-gold px-5 py-2.5 disabled:opacity-40 text-xs font-bold transition-all cursor-pointer"
                >
                  Validate &amp; Preview ({csvText.trim().split('\n').length > 1 ? csvText.trim().split('\n').length - 1 : 0} rows)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Validation Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#FAF7F9] border border-[#EDE3EA] text-center">
                  <div className="text-xs text-[#6B5563]">Total Rows</div>
                  <div className="text-2xl font-bold text-[#2B0F22] mt-0.5">{parsedLeads.length}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#E8F8F0] border border-[#A6E8C8] text-center">
                  <div className="text-xs text-[#166534] font-semibold">Ready to Call</div>
                  <div className="text-2xl font-bold text-[#166534] mt-0.5">
                    {parsedLeads.filter((l) => l.status === 'new').length}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FEECEE] border border-[#FDB8BF] text-center">
                  <div className="text-xs text-[#991B1B] font-semibold">Compliance Blocked</div>
                  <div className="text-2xl font-bold text-[#991B1B] mt-0.5">
                    {parsedLeads.filter((l) => l.status === 'blocked').length}
                  </div>
                </div>
              </div>

              {/* Validation Errors Notice */}
              {validationErrors.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#FEF7EC] border border-[#FCE1B6] text-[#92400E] text-xs">
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    <AlertTriangle className="w-4 h-4 text-[#F5A524]" />
                    <span>Compliance Validation Notes:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] max-h-24 overflow-y-auto">
                    {validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Leads Table Preview */}
              <div className="border border-[#EDE3EA] rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA]">
                    <tr>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5">Phone</th>
                      <th className="p-2.5">Source</th>
                      <th className="p-2.5">Consent</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE3EA] text-[#2B0F22]">
                    {parsedLeads.map((l) => (
                      <tr key={l.id} className="hover:bg-[#FAF7F9]">
                        <td className="p-2.5 font-bold text-[#2B0F22]">{l.name}</td>
                        <td className="p-2.5 font-mono text-[#B98A2E]">{l.phone}</td>
                        <td className="p-2.5 text-[#6B5563]">{l.source}</td>
                        <td className="p-2.5">
                          {l.consent ? (
                            <span className="text-[#166534] font-semibold">Yes</span>
                          ) : (
                            <span className="text-[#991B1B] font-semibold">No</span>
                          )}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              l.status === 'new'
                                ? 'bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8]'
                                : 'bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]'
                            }`}
                          >
                            {l.status === 'new' ? 'Eligible' : 'Blocked'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setActiveStep('input')}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] cursor-pointer"
                >
                  Back to Edit
                </button>
                <button
                  onClick={confirmImport}
                  className="staff-btn-gold flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2E0D25]" />
                  <span>Import {parsedLeads.length} Leads into Database</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
