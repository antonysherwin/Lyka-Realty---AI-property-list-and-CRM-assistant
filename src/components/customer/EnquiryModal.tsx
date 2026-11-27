import React, { useState } from 'react';
import { PropertyRecord } from '../../types/property';
import { EnquiryService } from '../../services/EnquiryService';
import { CustomerProfileService } from '../../services/CustomerProfileService';
import {
  X,
  Calendar,
  Clock,
  Phone,
  Mail,
  User,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  Building,
} from 'lucide-react';

interface EnquiryModalProps {
  property?: PropertyRecord | null;
  mode: 'viewing' | 'enquiry';
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  property,
  mode,
  onClose,
  onSuccess,
}) => {
  const currentCustomer = CustomerProfileService.getCurrentSessionCustomer();

  const [name, setName] = useState(currentCustomer?.name || '');
  const [phone, setPhone] = useState(currentCustomer?.phone || '+971 ');
  const [email, setEmail] = useState(currentCustomer?.email || '');
  const [contactMethod, setContactMethod] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp');
  const [viewingDate, setViewingDate] = useState('2026-10-12');
  const [viewingTime, setViewingTime] = useState('14:00');
  const [message, setMessage] = useState(
    mode === 'viewing'
      ? `I would like to schedule an in-person viewing for ${property?.address || 'this property'}.`
      : `Please provide verified floor plans and payment milestones for ${property?.address || 'this property'}.`
  );
  const [consent, setConsent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      alert('Consent is required to submit your enquiry.');
      return;
    }
    if (!phone || phone.trim().length < 8) {
      alert('Please enter a valid contact phone number.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Create Enquiry
      EnquiryService.createEnquiry({
        customer_id: currentCustomer?.customer_id || 'cust-' + Date.now(),
        customer_name: name,
        customer_phone: phone,
        customer_email: email || undefined,
        property_id: property?.property_id,
        package_id: property?.package_id,
        enquiry_type: mode === 'viewing' ? 'viewing_request' : 'brochure',
        message,
        preferred_viewing_date: mode === 'viewing' ? viewingDate : undefined,
        preferred_viewing_time: mode === 'viewing' ? viewingTime : undefined,
        preferred_contact_method: contactMethod,
        enquiry_status: 'new',
        consent_status: true,
      });

      // 2. Remember customer session info
      CustomerProfileService.setCurrentSessionCustomer({
        customer_id: currentCustomer?.customer_id || 'cust-' + Date.now(),
        name,
        phone,
        email,
        preferred_contact_method: contactMethod,
        consent_status: true,
        do_not_call: false,
        profile_source: 'Customer Website Enquiry',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      setIsDone(true);
      setTimeout(() => {
        onSuccess(
          mode === 'viewing'
            ? `Viewing request confirmed for ${name}. A Lyka Realty senior advisor will contact you via ${contactMethod}.`
            : `Enquiry submitted. A verified specialist will be in touch promptly.`
        );
        onClose();
      }, 1800);
    } catch (err) {
      console.warn('Enquiry submission error:', err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#1e0521] border border-[#54174e] rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col">
        {/* Header */}
        <div className="p-4 sm:px-6 border-b border-[#3d0e3a] bg-[#250727] flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-lg text-white">
              {mode === 'viewing' ? 'Request In-Person Viewing' : 'Property Enquiry & Details'}
            </h3>
            <p className="text-xs text-amber-200/60">
              Direct connection with licensed Lyka Realty specialists
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#2e092c] hover:bg-[#3d0d3b] text-amber-200/80 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Done State */}
        {isDone ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-serif text-lg font-bold text-white">Request Successfully Sent!</h4>
            <p className="text-xs text-amber-100/70 max-w-sm mx-auto">
              Thank you, {name}. Your viewing request has been scheduled in our system. A licensed advisor will confirm your appointment via {contactMethod}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
            {/* Selected Property Preview */}
            {property && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#260727] border border-[#481242]">
                <img
                  src={property.images[0]}
                  alt=""
                  className="w-14 h-14 rounded-xl object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white truncate text-sm">{property.address}</div>
                  <div className="text-amber-200/70 text-[11px] truncate">{property.community}</div>
                  <div className="text-xs font-serif font-bold text-[#f3cf7a]">
                    AED {property.price.toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            {/* Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#d4af37]" />
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Arun Kumar"
                  className="w-full bg-[#18041a] border border-[#4a1346] focus:border-[#d4af37] rounded-xl px-3 py-2 text-white placeholder-amber-200/30 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#d4af37]" />
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+971 50 123 4567"
                  className="w-full bg-[#18041a] border border-[#4a1346] focus:border-[#d4af37] rounded-xl px-3 py-2 text-white placeholder-amber-200/30 focus:outline-none"
                />
              </div>
            </div>

            {/* Email & Contact Preference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#d4af37]" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="w-full bg-[#18041a] border border-[#4a1346] focus:border-[#d4af37] rounded-xl px-3 py-2 text-white placeholder-amber-200/30 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-amber-200/70 font-semibold">Preferred Channel</label>
                <select
                  value={contactMethod}
                  onChange={(e) => setContactMethod(e.target.value as any)}
                  className="w-full bg-[#18041a] border border-[#4a1346] focus:border-[#d4af37] rounded-xl px-3 py-2 text-white focus:outline-none"
                >
                  <option value="whatsapp">WhatsApp Message</option>
                  <option value="phone">Phone Call</option>
                  <option value="email">Email Summary</option>
                </select>
              </div>
            </div>

            {/* Viewing Date & Time (if viewing mode) */}
            {mode === 'viewing' && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-[#260727] border border-[#481242]">
                <div className="space-y-1">
                  <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#d4af37]" />
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={viewingDate}
                    onChange={(e) => setViewingDate(e.target.value)}
                    className="w-full bg-[#18041a] border border-[#4a1346] rounded-xl px-2.5 py-1.5 text-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#d4af37]" />
                    Preferred Time
                  </label>
                  <select
                    value={viewingTime}
                    onChange={(e) => setViewingTime(e.target.value)}
                    className="w-full bg-[#18041a] border border-[#4a1346] rounded-xl px-2.5 py-1.5 text-white focus:outline-none"
                  >
                    <option value="10:00">10:00 AM (Morning)</option>
                    <option value="12:00">12:00 PM (Noon)</option>
                    <option value="14:00">02:00 PM (Afternoon)</option>
                    <option value="16:00">04:00 PM (Late Afternoon)</option>
                    <option value="18:00">06:00 PM (Sunset / Evening)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Message */}
            <div className="space-y-1">
              <label className="text-amber-200/70 font-semibold flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-[#d4af37]" />
                Notes or Questions
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-[#18041a] border border-[#4a1346] focus:border-[#d4af37] rounded-xl p-3 text-white placeholder-amber-200/30 focus:outline-none text-xs"
              />
            </div>

            {/* Consent Gate */}
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#230625] border border-[#451041]">
              <input
                type="checkbox"
                id="consent-check"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-[#d4af37] cursor-pointer"
              />
              <label htmlFor="consent-check" className="text-[11px] text-amber-100/75 leading-tight cursor-pointer">
                I authorize Lyka Realty to contact me regarding verified properties. No spam or unauthorized marketing calls. Opt-out honored at any time.
              </label>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitting || !consent}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#d4af37] via-[#e5c07b] to-[#b38f2a] text-[#19041d] font-bold text-sm shadow-xl shadow-[#d4af37]/20 hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : mode === 'viewing' ? 'Confirm Viewing Request' : 'Send Enquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
