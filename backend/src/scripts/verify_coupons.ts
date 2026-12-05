import prisma from '../config/prisma';
import { CouponService } from '../services/coupon.service';
import { AppointmentService } from '../services/appointment.service';
import { LabService } from '../services/lab.service';
import { PlatformFeeService } from '../services/platformFee.service';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function assertThrows(fn: () => Promise<any>, expectedSubstring: string, label: string) {
  try {
    await fn();
    throw new Error(`Expected error containing "${expectedSubstring}" for [${label}], but succeeded.`);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (!msg.toLowerCase().includes(expectedSubstring.toLowerCase())) {
      throw new Error(`Unexpected error for [${label}]: got "${msg}", expected "${expectedSubstring}"`);
    }
    console.log(`  ✓ [${label}] threw expected message: "${msg}"`);
  }
}

async function main() {
  console.log('====================================================');
  console.log('VERIFYING COUPON MANAGEMENT & BUSINESS RULES');
  console.log('====================================================\n');

  const createdCouponIds: string[] = [];
  let createdAppointmentId: string | null = null;
  let createdLabRequestId: string | null = null;
  let createdPatientIds: string[] = [];

  try {
    // Locate real test entities from DB
    const doctors = await prisma.doctor.findMany({
      where: { isActive: true, status: 'ACTIVE', hospital: { status: 'ACTIVE' } },
      include: { hospital: true },
      take: 2,
    });
    assert(doctors.length >= 2, 'Need at least 2 active doctors in active hospitals for verification');
    const doc1 = doctors[0];
    const doc2 = doctors.find((d) => d.hospitalId !== doc1.hospitalId) || doctors[1];

    const lab = await prisma.lab.findFirst({
      where: { status: { in: ['APPROVED', 'ACTIVE'] }, visibility: 'PUBLIC' },
      include: { tests: { where: { status: 'ACTIVE' }, take: 2 } },
    });

    const existingApt = await prisma.appointment.findFirst({
      where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
      include: { patient: true },
    });

    // Determine next valid working date for doc1
    const workingDays = (doc1.workingDays || 'Mon,Tue,Wed,Thu,Fri,Sat').split(',').map((s) => s.trim());
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let targetDateStr = '';
    for (let i = 1; i <= 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (workingDays.includes(dayNames[d.getDay()])) {
        targetDateStr = d.toISOString().split('T')[0];
        break;
      }
    }
    assert(Boolean(targetDateStr), 'Could not find a working date for doctor');

    const now = new Date();
    const pastStart = new Date(now.getTime() - 7 * 86400000);
    const futureExpiry = new Date(now.getTime() + 30 * 86400000);
    const pastExpiry = new Date(now.getTime() - 1 * 86400000);
    const futureStart = new Date(now.getTime() + 5 * 86400000);

    // 1. Unique Code Generation
    console.log('1. Testing Unique Coupon Code Generation...');
    const genCode = await CouponService.generateUniqueCode('TEST');
    assert(genCode.startsWith('TEST-') && genCode.length >= 9, `Generated code format unexpected: ${genCode}`);
    console.log(`  ✓ Generated unique code: ${genCode}\n`);

    // 2. Create Coupons (PERCENTAGE, FIXED, EXPIRED, UPCOMING, INACTIVE, SELECTED_HOSPITALS, SPECIFIC_CUSTOMERS, NEW_CUSTOMERS, STACKABLE)
    console.log('2. Creating test coupons across all configurations...');
    const pctCoupon = await CouponService.createCoupon({
      code: `${genCode}_PCT`,
      description: '20% off up to ₹150',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      minBookingAmount: 200,
      maxDiscountAmount: 150,
      targetType: 'ALL_CUSTOMERS',
      applicableTo: 'BOTH',
      startDate: pastStart,
      expiryDate: futureExpiry,
      totalUsageLimit: 10,
      perCustomerLimit: 1,
      allowMultiple: false,
      isActive: true,
    });
    createdCouponIds.push(pctCoupon.id);

    const fixedCoupon = await CouponService.createCoupon({
      code: `${genCode}_FIX`,
      description: 'Flat ₹50 off (stackable)',
      discountType: 'FIXED',
      discountValue: 50,
      minBookingAmount: 100,
      targetType: 'ALL_CUSTOMERS',
      applicableTo: 'BOTH',
      startDate: pastStart,
      expiryDate: futureExpiry,
      totalUsageLimit: 5,
      perCustomerLimit: 2,
      allowMultiple: true,
      isActive: true,
    });
    createdCouponIds.push(fixedCoupon.id);

    const stack2Coupon = await CouponService.createCoupon({
      code: `${genCode}_STK2`,
      description: 'Extra 10% off (stackable)',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minBookingAmount: 100,
      targetType: 'ALL_CUSTOMERS',
      applicableTo: 'BOTH',
      startDate: pastStart,
      expiryDate: futureExpiry,
      allowMultiple: true,
      isActive: true,
    });
    createdCouponIds.push(stack2Coupon.id);

    const expiredCoupon = await CouponService.createCoupon({
      code: `${genCode}_EXP`,
      discountType: 'FIXED',
      discountValue: 50,
      targetType: 'ALL_CUSTOMERS',
      startDate: new Date(now.getTime() - 10 * 86400000),
      expiryDate: pastExpiry,
      isActive: true,
    });
    createdCouponIds.push(expiredCoupon.id);

    const upcomingCoupon = await CouponService.createCoupon({
      code: `${genCode}_FUT`,
      discountType: 'FIXED',
      discountValue: 50,
      targetType: 'ALL_CUSTOMERS',
      startDate: futureStart,
      expiryDate: futureExpiry,
      isActive: true,
    });
    createdCouponIds.push(upcomingCoupon.id);

    const hospCoupon = await CouponService.createCoupon({
      code: `${genCode}_HOSP`,
      discountType: 'FIXED',
      discountValue: 75,
      targetType: 'SELECTED_HOSPITALS',
      hospitalIds: [doc1.hospitalId],
      startDate: pastStart,
      expiryDate: futureExpiry,
      isActive: true,
    });
    createdCouponIds.push(hospCoupon.id);

    const specCoupon = await CouponService.createCoupon({
      code: `${genCode}_VIP`,
      discountType: 'FIXED',
      discountValue: 120,
      targetType: 'SPECIFIC_CUSTOMERS',
      customers: [{ mobileNumber: '9888877777', email: 'vip@example.com', customerName: 'VIP Tester' }],
      startDate: pastStart,
      expiryDate: futureExpiry,
      isActive: true,
    });
    createdCouponIds.push(specCoupon.id);

    const newCustCoupon = await CouponService.createCoupon({
      code: `${genCode}_NEW`,
      discountType: 'FIXED',
      discountValue: 100,
      targetType: 'NEW_CUSTOMERS',
      startDate: pastStart,
      expiryDate: futureExpiry,
      isActive: true,
    });
    createdCouponIds.push(newCustCoupon.id);
    console.log('  ✓ Created 8 test coupons.\n');

    // 3. Test Validation Messages & Edge Cases
    console.log('3. Testing validation messages (invalid, expired, upcoming, inactive, min amount, audience)...');
    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: ['NON_EXISTENT_999'],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
        }),
      'invalid or does not exist',
      'Invalid Code'
    );

    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [expiredCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
        }),
      'expired',
      'Expired Coupon'
    );

    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [upcomingCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
        }),
      'not active yet',
      'Future Coupon'
    );

    await CouponService.toggleCouponStatus(pctCoupon.id, false);
    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [pctCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
          customerMobile: '9876543210',
        }),
      'currently inactive',
      'Deactivated Coupon'
    );
    await CouponService.toggleCouponStatus(pctCoupon.id, true);

    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [pctCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 100,
          customerMobile: '9876543210',
        }),
      'Minimum booking amount',
      'Minimum Amount Check'
    );

    if (doc2.hospitalId !== doc1.hospitalId) {
      await assertThrows(
        () =>
          CouponService.validateAndCalculateCoupons({
            codes: [hospCoupon.code],
            bookingType: 'APPOINTMENT',
            hospitalId: doc2.hospitalId,
            serviceAmount: 500,
            customerMobile: '9876543210',
          }),
        'not applicable for this hospital',
        'Hospital Restriction'
      );
    }

    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [specCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
          customerMobile: '9111111111',
        }),
      'restricted to selected customers',
      'Specific Customer Restriction'
    );

    if (existingApt?.patient) {
      await assertThrows(
        () =>
          CouponService.validateAndCalculateCoupons({
            codes: [newCustCoupon.code],
            bookingType: 'APPOINTMENT',
            hospitalId: doc1.hospitalId,
            serviceAmount: 500,
            customerMobile: existingApt.patient.mobileNumber,
            customerEmail: existingApt.patient.email,
          }),
        'first-time new customers only',
        'Existing Customer Rejected for NEW_CUSTOMERS'
      );
    }

    // Rule 4: Multi-coupon prevention vs explicit stacking
    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [pctCoupon.code, fixedCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: 500,
          customerMobile: '9876543210',
        }),
      'Multiple coupons cannot be combined',
      'Rule 4 Non-Stackable Enforcement'
    );

    const stackCalc = await CouponService.validateAndCalculateCoupons({
      codes: [fixedCoupon.code, stack2Coupon.code],
      bookingType: 'APPOINTMENT',
      hospitalId: doc1.hospitalId,
      serviceAmount: 500,
      customerMobile: '9876543210',
    });
    // 500 -> -50 = 450 -> -10% (45) = 405, total discount = 95
    assert(stackCalc.totalDiscountAmount === 95, `Expected stacked discount 95, got ${stackCalc.totalDiscountAmount}`);
    console.log(`  ✓ Stackable multi-coupon discount verified: ₹${stackCalc.totalDiscountAmount} off ₹500\n`);

    // 4. Rule 6: Platform commission calculated separately from coupon discount
    console.log('4. Verifying Rule 6 (Platform Fee & Discount separation) + Appointment End-to-End...');
    const rawFeeCalc = await PlatformFeeService.calculateFee(doc1.hospitalId, doc1.consultationFee);
    const freshMobile = '9777766665';
    const freshEmail = `coupontest_${Date.now()}@example.com`;

    const pendingBooking = await AppointmentService.createPendingAppointment({
      hospitalId: doc1.hospitalId,
      doctorId: doc1.id,
      appointmentDate: targetDateStr,
      timeSlot: 'OPD Consultation',
      patient: {
        fullName: 'Coupon E2E Tester',
        mobileNumber: freshMobile,
        email: freshEmail,
        age: 30,
        gender: 'Male',
      },
      couponCode: pctCoupon.code.toLowerCase(), // Also verify case-insensitive coupon entry!
    });

    createdAppointmentId = pendingBooking.appointment.id;
    createdPatientIds.push(pendingBooking.appointment.patientId);

    const expectedDiscount = CouponService.computeSingleDiscount(pctCoupon, doc1.consultationFee);
    const expectedTotal = Math.round((Math.max(0, doc1.consultationFee - expectedDiscount) + rawFeeCalc.platformFee) * 100) / 100;

    assert(pendingBooking.appointment.discountAmount === expectedDiscount, 'Appointment discountAmount mismatch');
    assert(pendingBooking.appointment.platformFee === rawFeeCalc.platformFee, 'Platform fee must remain independent of coupon discount!');
    assert(pendingBooking.appointment.totalAmount === expectedTotal, 'Appointment totalAmount mismatch');
    console.log(`  ✓ Pending Appointment created: Original=₹${doc1.consultationFee}, Discount=-₹${expectedDiscount}, PlatformFee=₹${rawFeeCalc.platformFee}, Final=₹${expectedTotal}`);

    // Confirm payment -> redemption becomes APPLIED and usedCount increments
    await AppointmentService.confirmAppointmentPayment({
      appointmentId: createdAppointmentId,
      razorpayOrderId: pendingBooking.paymentOrder.orderId,
      razorpayPaymentId: `pay_test_${Date.now()}`,
      razorpaySignature: `simulated_sig_${pendingBooking.paymentOrder.orderId}`,
    });

    const afterConfirmCoupon = await prisma.coupon.findUnique({ where: { id: pctCoupon.id } });
    assert(afterConfirmCoupon?.usedCount === 1, `Expected usedCount=1 after payment confirm, got ${afterConfirmCoupon?.usedCount}`);

    // Re-applying same 1-per-customer coupon must fail
    await assertThrows(
      () =>
        CouponService.validateAndCalculateCoupons({
          codes: [pctCoupon.code],
          bookingType: 'APPOINTMENT',
          hospitalId: doc1.hospitalId,
          serviceAmount: doc1.consultationFee,
          customerMobile: freshMobile,
          customerEmail: freshEmail,
        }),
      'already used coupon',
      'Per-Customer Usage Limit Enforcement'
    );

    // Cancel appointment -> redemption REVERSED & usedCount decrements
    await AppointmentService.cancelAppointment(createdAppointmentId, 'Verification cleanup test');
    const afterCancelCoupon = await prisma.coupon.findUnique({ where: { id: pctCoupon.id } });
    assert(afterCancelCoupon?.usedCount === 0, `Expected usedCount=0 after cancellation reversal, got ${afterCancelCoupon?.usedCount}`);
    console.log('  ✓ Payment confirmation & cancellation reversal verified.\n');

    // 5. Lab Booking End-to-End with Coupon
    if (lab && lab.tests.length > 0) {
      console.log('5. Verifying Lab Booking Coupon Application...');
      const labBooking = await LabService.bookCustomerLabTest({
        labId: lab.id,
        patientName: 'Lab Coupon Tester',
        mobileNumber: '9666655554',
        email: `labcoupon_${Date.now()}@example.com`,
        testIds: lab.tests.map((t) => t.id),
        couponCode: fixedCoupon.code,
      });
      createdLabRequestId = labBooking.id;

      const labRecord = await prisma.labTestRequest.findUnique({ where: { id: labBooking.id } });
      if (labRecord?.patientId) createdPatientIds.push(labRecord.patientId);

      assert((labRecord?.discountAmount || 0) > 0, 'Lab booking should have positive discountAmount');
      assert(labRecord?.couponCode === fixedCoupon.code, 'Lab booking couponCode mismatch');

      const afterLabCoupon = await prisma.coupon.findUnique({ where: { id: fixedCoupon.id } });
      assert(afterLabCoupon?.usedCount === 1, 'Expected fixedCoupon usedCount=1 after lab booking');
      console.log(`  ✓ Lab Booking #${labBooking.requestNumber}: Original=₹${labRecord?.originalAmount}, Discount=-₹${labRecord?.discountAmount}, Total=₹${labRecord?.totalAmount}\n`);
    }

    // 6. Super Admin Analytics & History check
    console.log('6. Verifying Super Admin Analytics & Redemption History...');
    const analytics = await CouponService.getDashboardAnalytics();
    assert(analytics.totalCoupons >= 8, 'Analytics totalCoupons count too low');
    const history = await CouponService.getRedemptionHistory({ search: genCode });
    assert(history.redemptions.length >= 1, 'Expected redemption history records');
    console.log(`  ✓ Analytics verified: totalCoupons=${analytics.totalCoupons}, active=${analytics.activeCoupons}, redemptions=${analytics.totalRedemptions}\n`);

    console.log('====================================================');
    console.log('ALL COUPON TESTS PASSED SUCCESSFULLY! ✓');
    console.log('====================================================');
  } finally {
    // Cleanup test records cleanly
    if (createdAppointmentId) {
      await prisma.couponRedemption.deleteMany({ where: { appointmentId: createdAppointmentId } });
      await prisma.digitalOP.deleteMany({ where: { appointmentId: createdAppointmentId } });
      await prisma.payment.deleteMany({ where: { appointmentId: createdAppointmentId } });
      await prisma.notification.deleteMany({
        where: { metadata: { contains: createdAppointmentId } },
      });
      await prisma.appointment.deleteMany({ where: { id: createdAppointmentId } });
    }
    if (createdLabRequestId) {
      await prisma.couponRedemption.deleteMany({ where: { labRequestId: createdLabRequestId } });
      await prisma.labTestRequest.deleteMany({ where: { id: createdLabRequestId } });
    }
    if (createdPatientIds.length > 0) {
      await prisma.patient.deleteMany({ where: { id: { in: createdPatientIds } } });
    }
    if (createdCouponIds.length > 0) {
      await prisma.couponRedemption.deleteMany({ where: { couponId: { in: createdCouponIds } } });
      await prisma.coupon.deleteMany({ where: { id: { in: createdCouponIds } } });
    }
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('\n✗ VERIFICATION FAILED:', e);
  process.exit(1);
});
