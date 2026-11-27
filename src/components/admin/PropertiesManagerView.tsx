import React, { useState, useEffect } from 'react';
import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  AvailabilityStatus,
  PropertyType,
} from '../../types/property';
import { PropertyService } from '../../services/PropertyService';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Edit2,
  Check,
  X,
  UploadCloud,
  Download,
  ShieldCheck,
  BadgeAlert,
  Save,
  CheckCircle2,
  RefreshCw,
  Layers,
} from 'lucide-react';

interface PropertiesManagerViewProps {
  onOpenBulkUpload: () => void;
  onToast: (msg: string) => void;
}

export const PropertiesManagerView: React.FC<PropertiesManagerViewProps> = ({
  onOpenBulkUpload,
  onToast,
}) => {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<AvailabilityStatus>('available');
  const [isAddingNew, setIsAddingNew] = useState(false);

  // New property form state
  const [newProp, setNewProp] = useState<Partial<PropertyRecord>>({
    address: '',
    community: 'Dubai Marina',
    city: 'Dubai',
    price: 1500000,
    bedrooms: 2,
    bathrooms: 2,
    area_sqft: 1100,
    property_type: 'apartment',
    completion_status: 'ready',
    availability_status: 'available',
    currency: 'AED',
    is_sample: false,
    verification_status: 'verified',
    images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80'],
    description: 'Newly added verified listing in Dubai.',
    amenities: ['Covered Parking', 'Swimming Pool', 'Gym'],
  });

  const loadInventory = async () => {
    const [props, pkgs] = await Promise.all([
      PropertyService.getProperties(),
      PropertyService.getPackages(),
    ]);
    setProperties(props);
    setPackages(pkgs);
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleStartEdit = (p: PropertyRecord) => {
    setEditingPropertyId(p.property_id);
    setEditPrice(p.price);
    setEditStatus(p.availability_status);
  };

  const handleSaveEdit = async (propertyId: string) => {
    try {
      const updated = await PropertyService.updateProperty(propertyId, {
        price: editPrice,
        availability_status: editStatus,
        last_verified_at: new Date().toISOString(),
      });
      if (updated) {
        setProperties((prev) =>
          prev.map((item) => (item.property_id === propertyId ? updated : item))
        );
        onToast(`Property #${propertyId} updated. Price: AED ${editPrice.toLocaleString()} (${editStatus})`);
      }
    } catch (e) {
      console.warn('Update failed:', e);
    } finally {
      setEditingPropertyId(null);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const created: PropertyRecord = {
      property_id: 'prop-' + Date.now(),
      project_id: 'proj-001',
      unit_number: 'UNIT-' + Math.floor(Math.random() * 900 + 100),
      property_type: (newProp.property_type as PropertyType) || 'apartment',
      bedrooms: Number(newProp.bedrooms) || 1,
      bathrooms: Number(newProp.bathrooms) || 1,
      area_sqft: Number(newProp.area_sqft) || 800,
      price: Number(newProp.price) || 1000000,
      currency: 'AED',
      city: newProp.city || 'Dubai',
      community: newProp.community || 'Dubai Marina',
      address: newProp.address || 'Signature Residence',
      furnishing_status: 'semi-furnished',
      availability_status: (newProp.availability_status as AvailabilityStatus) || 'available',
      completion_status: 'ready',
      amenities: newProp.amenities || ['Covered Parking', 'Pool'],
      parking: 1,
      balcony: true,
      images: newProp.images || ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80'],
      description: newProp.description || 'Verified residence in Dubai.',
      is_sample: false,
      verification_status: 'verified',
      last_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await PropertyService.saveProperty(created);
    setProperties((prev) => [created, ...prev]);
    setIsAddingNew(false);
    onToast(`Added new listing: ${created.address} (AED ${created.price.toLocaleString()})`);
  };

  const handleExportCSV = () => {
    const headers = [
      'property_id',
      'address',
      'community',
      'city',
      'property_type',
      'bedrooms',
      'bathrooms',
      'area_sqft',
      'price',
      'availability_status',
      'completion_status',
      'is_sample',
      'verification_status',
    ];
    const rows = properties.map((p) =>
      [
        p.property_id,
        `"${p.address}"`,
        `"${p.community}"`,
        p.city,
        p.property_type,
        p.bedrooms,
        p.bathrooms,
        p.area_sqft,
        p.price,
        p.availability_status,
        p.completion_status,
        p.is_sample,
        p.verification_status,
      ].join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `lyka_inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onToast('Exported inventory catalog as CSV.');
  };

  const filteredProperties = properties.filter((p) => {
    const matchesSearch =
      searchTerm === '' ||
      p.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.community.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.property_id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === 'all' || p.property_type === selectedType;
    const matchesStatus = selectedStatus === 'all' || p.availability_status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-[#EDE3EA] shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-[#B98A2E]" />
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">Property &amp; Package Inventory</h2>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] font-semibold">
              {properties.length} Total Units
            </span>
          </div>
          <p className="text-xs text-[#6B5563]">
            Real-time management for projects, properties, pricing, and availability. Updates sync instantly to Customer AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddingNew(true)}
            className="staff-btn-gold shimmer-active flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#2E0D25]" />
            <span>Add Property</span>
          </button>

          <button
            onClick={onOpenBulkUpload}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] text-xs font-semibold text-[#2B0F22] transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-[#B98A2E]" />
            <span>Bulk Import CSV</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] text-xs font-medium text-[#6B5563] hover:text-[#2B0F22] transition-all cursor-pointer"
            title="Download CSV export"
          >
            <Download className="w-4 h-4 text-[#B98A2E]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Add New Property Drawer/Form */}
      {isAddingNew && (
        <form
          onSubmit={handleCreateProperty}
          className="p-6 rounded-2xl bg-white border border-[#D4A24C] space-y-4 animate-in slide-in-from-top duration-200 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3">
            <h3 className="font-bold text-sm text-[#2B0F22] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B98A2E]" />
              Add New Verified Property Listing
            </h3>
            <button
              type="button"
              onClick={() => setIsAddingNew(false)}
              className="p-1 rounded-lg hover:bg-[#FAF7F9] text-[#9A8794] hover:text-[#2B0F22]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Address / Unit Name *</label>
              <input
                type="text"
                required
                value={newProp.address}
                onChange={(e) => setNewProp({ ...newProp, address: e.target.value })}
                placeholder="e.g. Marina Cove Tower 2, Apt 1102"
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Community *</label>
              <select
                value={newProp.community}
                onChange={(e) => setNewProp({ ...newProp, community: e.target.value })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              >
                <option value="Dubai Marina">Dubai Marina</option>
                <option value="Downtown Dubai">Downtown Dubai</option>
                <option value="Jumeirah Village Circle (JVC)">Jumeirah Village Circle (JVC)</option>
                <option value="Palm Jumeirah">Palm Jumeirah</option>
                <option value="Dubai Creek Harbour">Dubai Creek Harbour</option>
                <option value="Dubai South">Dubai South</option>
                <option value="Damac Hills 2">Damac Hills 2</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Price (AED) *</label>
              <input
                type="number"
                required
                value={newProp.price}
                onChange={(e) => setNewProp({ ...newProp, price: Number(e.target.value) })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Property Type</label>
              <select
                value={newProp.property_type}
                onChange={(e) => setNewProp({ ...newProp, property_type: e.target.value as any })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              >
                <option value="apartment">Apartment</option>
                <option value="studio">Studio</option>
                <option value="townhouse">Townhouse</option>
                <option value="villa">Villa</option>
                <option value="penthouse">Penthouse</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Bedrooms (0 for Studio)</label>
              <input
                type="number"
                value={newProp.bedrooms}
                onChange={(e) => setNewProp({ ...newProp, bedrooms: Number(e.target.value) })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Area (sqft)</label>
              <input
                type="number"
                value={newProp.area_sqft}
                onChange={(e) => setNewProp({ ...newProp, area_sqft: Number(e.target.value) })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsAddingNew(false)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] text-[#2B0F22] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="staff-btn-gold px-5 py-2 text-xs font-bold shadow-xs cursor-pointer"
            >
              Save to Catalog
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#EDE3EA] flex flex-col md:flex-row items-center justify-between gap-3 text-xs shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#9A8794] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search address, community, ID..."
            className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl pl-9 pr-3.5 py-2 text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C] text-xs"
          >
            <option value="all">All Types</option>
            <option value="studio">Studio</option>
            <option value="apartment">Apartment</option>
            <option value="townhouse">Townhouse</option>
            <option value="villa">Villa</option>
            <option value="penthouse">Penthouse</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C] text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
            <option value="off-market">Off-Market</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#EDE3EA] bg-white shadow-sm">
        <table className="w-full text-left text-xs text-[#2B0F22]">
          <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
            <tr>
              <th className="py-3.5 px-4">Property</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4">Specs</th>
              <th className="py-3.5 px-4">Price (AED)</th>
              <th className="py-3.5 px-4">Availability</th>
              <th className="py-3.5 px-4">Data Source</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE3EA]">
            {filteredProperties.map((p) => {
              const isEditing = editingPropertyId === p.property_id;

              return (
                <tr key={p.property_id} className="hover:bg-[#FAF7F9] transition-colors">
                  {/* Property Info */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover bg-[#FAF7F9] border border-[#EDE3EA] flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[#2B0F22] truncate max-w-[200px]">{p.address}</div>
                        <div className="text-[11px] text-[#6B5563] capitalize">
                          {p.property_type} • ID: {p.property_id}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Location */}
                  <td className="py-3.5 px-4">
                    <div className="text-[#2B0F22] font-semibold">{p.community}</div>
                    <div className="text-[11px] text-[#6B5563]">{p.city}</div>
                  </td>

                  {/* Specs */}
                  <td className="py-3.5 px-4 font-mono">
                    <div className="text-[#2B0F22] font-semibold">{p.bedrooms === 0 ? 'Studio' : `${p.bedrooms} Beds`} • {p.bathrooms} Baths</div>
                    <div className="text-[11px] text-[#9A8794]">{p.area_sqft} sqft</div>
                  </td>

                  {/* Price (Editable) */}
                  <td className="py-3.5 px-4">
                    {isEditing ? (
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(Number(e.target.value))}
                        className="w-32 bg-[#FAF7F9] border border-[#D4A24C] rounded-xl px-2.5 py-1 text-[#2B0F22] font-mono text-xs focus:outline-none"
                      />
                    ) : (
                      <div className="font-bold text-[#B98A2E] font-mono text-sm">
                        AED {p.price.toLocaleString()}
                      </div>
                    )}
                  </td>

                  {/* Availability (Editable) */}
                  <td className="py-3.5 px-4">
                    {isEditing ? (
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                        className="bg-[#FAF7F9] border border-[#D4A24C] rounded-xl px-2 py-1 text-[#2B0F22] text-xs focus:outline-none"
                      >
                        <option value="available">Available</option>
                        <option value="reserved">Reserved</option>
                        <option value="sold">Sold</option>
                        <option value="off-market">Off-Market</option>
                      </select>
                    ) : (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          p.availability_status === 'available'
                            ? 'bg-[#E8F8F0] border border-[#A6E8C8] text-[#166534]'
                            : p.availability_status === 'reserved'
                            ? 'bg-[#FEF7EC] border border-[#FCE1B6] text-[#92400E]'
                            : 'bg-[#FEECEE] border border-[#FDB8BF] text-[#991B1B]'
                        }`}
                      >
                        {p.availability_status}
                      </span>
                    )}
                  </td>

                  {/* Data Source Badge */}
                  <td className="py-3.5 px-4">
                    {p.verification_status === 'verified' ? (
                      <span className="flex items-center gap-1.5 text-[11px] text-[#166534] font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1FA971]" />
                        Verified
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[11px] text-[#B98A2E] font-semibold">
                        <BadgeAlert className="w-3.5 h-3.5 text-[#D4A24C]" />
                        Sample Baseline
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    {isEditing ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleSaveEdit(p.property_id)}
                          className="p-1.5 rounded-xl bg-[#1FA971] hover:bg-[#168958] text-white cursor-pointer shadow-2xs"
                          title="Save price & status"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingPropertyId(null)}
                          className="p-1.5 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] text-[#6B5563] hover:text-[#2B0F22] cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleStartEdit(p)}
                        className="p-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#B98A2E] cursor-pointer border border-[#EDE3EA] transition-colors"
                        title="Edit Price or Availability"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
