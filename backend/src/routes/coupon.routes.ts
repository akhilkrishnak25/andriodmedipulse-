import { Router } from 'express';
import { CouponController } from '../controllers/coupon.controller';

const router = Router();

// Customer-facing endpoints (Zero-login guest booking compatible)
router.get('/available', CouponController.getAvailableCoupons);
router.post('/validate', CouponController.validateCoupon);

export default router;
