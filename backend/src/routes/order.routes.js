
import { Router } from "express";
import {
  checkout,
  getOrder,
  listAllOrders,
  listMyOrders,
  returnOrder
} from "../controllers/order.controller.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import {  adminOrdersQuery, listOrdersQuery } from "../validators/order.js";

const orderRouter = Router();

orderRouter.use(protect);

orderRouter.post("/checkout", checkout);
orderRouter.get("/admin/all", restrictTo("admin"), validate({ query: adminOrdersQuery }), listAllOrders);
orderRouter.get("/", validate({ query: listOrdersQuery }), listMyOrders);
orderRouter.get("/:id", validate({ params: idParams }), getOrder);
orderRouter.patch("/:id/return", validate({ params: idParams }), returnOrder);

export default orderRouter;
