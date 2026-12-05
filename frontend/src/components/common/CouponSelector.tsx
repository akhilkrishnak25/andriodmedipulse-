import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TicketPercent,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  Tag,
  Sparkles,
} from 'lucide-react';
import { couponsApi } from '../../api/coupons.api';
import { AvailableCoupon, CouponValidationResponse } from '../../types';
import { Button } from '../ui/Button';

interface CouponSelectorProps {
  bookingType: 'APPOINTMENT' | 'LAB_TEST';
  hospitalId?: string;
  labId?: string;
  serviceAmount: number;
  customerMobile?: string;
  customerEmail?: string;
  appliedCalculation: CouponValidationResponse | null;
  onCalculationChange: (calc: CouponValidationResponse | null) => void;
  disabled?: boolean;
  accentColor?: 'royal' | 'purple';
}

export const CouponSelector: React.FC<CouponSelectorProps> = ({
  bookingType,
  hospitalId,
  labId,
  serviceAmount,
  customerMobile,
  customerEmail,
  appliedCalculation,
  onCalculationChange,
  disabled = false,
  accentColor = 'royal',
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [showAvailable, setShowAvailable] = useState(false);

  const appliedCodes = (appliedCalculation?.appliedCoupons || []).map((c) => c.code);
  const appliedCodesKey = appliedCodes.join(',');

  // Fetch customer-available coupons for this booking context
  const {
    data: availableCoupons = [],
    isLoading: loadingAvailable,
    refetch: refetchAvailable,
  } = useQuery({
    queryKey: [
      'available-coupons',
      bookingType,
      hospitalId || '',
      labId || '',
      serviceAmount,
      customerMobile || '',
      customerEmail || '',
    ],
    queryFn: () =>
      couponsApi.getAvailable({
        bookingType,
        hospitalId,
        labId,
        serviceAmount,
        mobileNumber: customerMobile,
        email: customerEmail,
      }),
    enabled: !disabled && (Boolean(hospitalId) || Boolean(labId)),
  });

  // Re-validate applied coupons if cart/service amount or customer identifiers change
  const lastSyncRef = useRef<string>('');
  useEffect(() => {
    if (!appliedCodesKey || disabled) return;

    const syncSignature = `${appliedCodesKey}|${serviceAmount}|${hospitalId || ''}|${labId || ''}|${customerMobile || ''}|${customerEmail || ''}`;
    if (lastSyncRef.current === syncSignature) return;

    const timer = setTimeout(async () => {
      lastSyncRef.current = syncSignature;
      try {
        const res = await couponsApi.validate({
          codes: appliedCodes,
          bookingType,
          hospitalId: hospitalId || null,
          labId: labId || null,
          serviceAmount,
          customerMobile: customerMobile || null,
          customerEmail: customerEmail || null,
        });
        onCalculationChange(res);
      } catch (err: any) {
        onCalculationChange(null);
        setSuccessNotice(null);
        setErrorMessage(err?.message || 'Applied coupon is no longer valid for the updated booking details.');
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [appliedCodesKey, serviceAmount, hospitalId, labId, customerMobile, customerEmail, disabled]);

  const handleApplyCode = async (rawCode?: string) => {
    const codeToApply = (rawCode ?? couponInput).trim().toUpperCase();
    if (!codeToApply) {
      setErrorMessage('Please enter a coupon code.');
      return;
    }

    setErrorMessage(null);
    setSuccessNotice(null);
    setIsValidating(true);

    try {
      const result = await couponsApi.validate({
        code: codeToApply,
        bookingType,
        hospitalId: hospitalId || null,
        labId: labId || null,
        serviceAmount,
        customerMobile: customerMobile || null,
        customerEmail: customerEmail || null,
        alreadyAppliedCodes: appliedCodes,
      });

      onCalculationChange(result);
      setCouponInput('');
      setSuccessNotice(
        `Coupon "${codeToApply}" applied! Total savings: ₹${result.totalDiscountAmount.toFixed(2)}`
      );
      refetchAvailable();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to apply coupon code.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleRemoveCode = async (codeToRemove: string) => {
    setErrorMessage(null);
    setSuccessNotice(null);
    const remaining = appliedCodes.filter((c) => c !== codeToRemove);

    if (remaining.length === 0) {
      onCalculationChange(null);
      return;
    }

    try {
      setIsValidating(true);
      const result = await couponsApi.validate({
        codes: remaining,
        bookingType,
        hospitalId: hospitalId || null,
        labId: labId || null,
        serviceAmount,
        customerMobile: customerMobile || null,
        customerEmail: customerEmail || null,
      });
      onCalculationChange(result);
    } catch (err: any) {
      onCalculationChange(null);
      setErrorMessage(err?.message || 'Could not recalculate remaining coupons.');
    } finally {
      setIsValidating(false);
    }
  };

  const accentBtnClass =
    accentColor === 'purple'
      ? 'bg-purple-600 hover:bg-purple-700 text-white'
      : 'bg-royal-600 hover:bg-royal-700 text-white';
  const accentTextClass = accentColor === 'purple' ? 'text-purple-700' : 'text-royal-700';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      {/* Header + View Available Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TicketPercent className={`w-4 h-4 ${accentTextClass}`} />
          <span className="text-xs font-extrabold text-slate-900">
            Have a Promo / Discount Coupon?
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAvailable((prev) => !prev)}
          disabled={disabled}
          className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-full border transition-colors ${
            accentColor === 'purple'
              ? 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'
              : 'border-royal-200 bg-royal-50 text-royal-700 hover:bg-royal-100'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          View Available Coupons ({availableCoupons.length})
          {showAvailable ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Coupon Input Row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={couponInput}
            disabled={disabled || isValidating}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyCode();
              }
            }}
            placeholder="Enter coupon code (e.g. SAVE20)"
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-500"
          />
        </div>
        <Button
          type="button"
          size="sm"
          disabled={disabled || !couponInput.trim()}
          isLoading={isValidating}
          onClick={() => handleApplyCode()}
          className={`${accentBtnClass} font-bold text-xs px-4 shrink-0`}
        >
          Apply
        </Button>
      </div>

      {/* Clear Error Alert */}
      {errorMessage && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-semibold flex-1">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Applied Coupons Badges */}
      {appliedCalculation && appliedCalculation.appliedCoupons.length > 0 && (
        <div className="space-y-2">
          {appliedCalculation.appliedCoupons.map((ac) => (
            <div
              key={ac.code}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-mono font-black text-emerald-900">{ac.code}</span>
                  <span className="text-[11px] text-emerald-700 font-semibold ml-2">
                    Saved ₹{ac.discountAmount.toFixed(2)}
                  </span>
                  {ac.description && (
                    <p className="text-[10px] text-emerald-700/80 truncate">{ac.description}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveCode(ac.code)}
                disabled={isValidating}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 px-2 py-1 rounded-lg hover:bg-rose-50 flex items-center gap-1 shrink-0"
              >
                <X className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Success Toast Notice */}
      {successNotice && !errorMessage && appliedCodes.length > 0 && (
        <p className="text-[11px] text-emerald-700 font-semibold">{successNotice}</p>
      )}

      {/* Collapsible Available Coupons Drawer */}
      {showAvailable && (
        <div className="pt-2 border-t border-slate-100 space-y-2 max-h-60 overflow-y-auto pr-1">
          {loadingAvailable ? (
            <p className="text-[11px] text-slate-400 text-center py-3">
              Checking available offers...
            </p>
          ) : availableCoupons.length === 0 ? (
            <p className="text-[11px] text-slate-400 text-center py-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No promotional coupons are currently active for this booking.
            </p>
          ) : (
            availableCoupons.map((c: AvailableCoupon) => {
              const isAlreadyApplied = appliedCodes.includes(c.code);
              return (
                <div
                  key={c.id}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                    isAlreadyApplied
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : c.isEligible
                      ? 'bg-slate-50 border-slate-200 hover:border-royal-300'
                      : 'bg-slate-50/60 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-royal-800 bg-white px-2 py-0.5 rounded border border-royal-200">
                        {c.code}
                      </span>
                      <span className="font-extrabold text-emerald-700 text-[11px]">
                        {c.discountType === 'PERCENTAGE'
                          ? `${c.discountValue}% OFF`
                          : `₹${c.discountValue} OFF`}
                      </span>
                      {c.targetType === 'NEW_CUSTOMERS' && (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                          New Customers
                        </span>
                      )}
                      {c.allowMultiple && (
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">
                          Stackable
                        </span>
                      )}
                    </div>

                    {c.description && (
                      <p className="text-[11px] text-slate-600">{c.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                      {c.minBookingAmount > 0 && <span>Min ₹{c.minBookingAmount}</span>}
                      {c.maxDiscountAmount != null && <span>• Max ₹{c.maxDiscountAmount}</span>}
                      <span>• Valid till {new Date(c.expiryDate).toLocaleDateString('en-IN')}</span>
                    </div>

                    {!c.isEligible && c.ineligibilityReason && (
                      <p className="text-[10px] font-bold text-amber-700">
                        {c.ineligibilityReason}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    {isAlreadyApplied ? (
                      <span className="text-[11px] font-bold text-emerald-700 px-2.5 py-1 rounded-lg bg-emerald-100 inline-block">
                        Applied
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={c.isEligible ? 'primary' : 'outline'}
                        disabled={disabled || isValidating}
                        onClick={() => handleApplyCode(c.code)}
                        className="text-[11px] font-bold"
                      >
                        {c.estimatedDiscount > 0 && c.isEligible
                          ? `Apply (-₹${c.estimatedDiscount.toFixed(0)})`
                          : 'Apply'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
