import express from "express";
import { PaymentController } from "../Controllers/paymentController.js";

const router = express.Router();

router.post("/payos/create", PaymentController.createPayOSPayment);
router.post("/payos/webhook", PaymentController.payOSWebhook);
router.post("/payos/confirm-webhook", PaymentController.confirmWebhook);
router.get("/", PaymentController.getPayments);
router.get("/success", (req, res) => {
  res.redirect(`${process.env.FRONTEND_URL}/payment/success`);
});

router.get("/cancel", (req, res) => {
  res.redirect(`${process.env.FRONTEND_URL}/payment/cancel`);
});
router.post("/payos/update-cancel", PaymentController.updatePaymentStatusOnCancel);
router.post("/payos/update-success", PaymentController.updatePaymentStatusOnSuccess);
export default router;
