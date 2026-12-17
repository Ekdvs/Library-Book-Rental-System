
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { Book } from "../models/Book.js";
import { Cart } from "../models/Cart.js";
import { Order } from "../models/Order.js";
import { sendRentalConfirmation } from "../services/email.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { round2 } from "../utils/money.js";
import { paginationMeta } from "../utils/pagination.js";

export const checkout = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, "Your cart is empty");
  }

  await cart.populate("items.book");

  const lines = [];
  const problems = [];

  for (const item of cart.items) {
    const book = item.book;

    if (!book) {
      problems.push("A book in your cart no longer exists. Remove it and try again.");
      continue;
    }

    if (!book.formats.includes(item.format)) {
      problems.push(`"${book.title}" is no longer available as ${item.format}`);
      continue;
    }

    if (book.availableCopies < item.quantity) {
      problems.push(`"${book.title}": you want ${item.quantity} but only ${book.availableCopies} available`);
      continue;
    }

    lines.push({
      book: book._id,
      title: book.title,
      author: book.author,
      format: item.format,
      quantity: item.quantity,
      feePerBook: Number(env.RENTAL_FEE_PER_BOOK)
    });
  }

  if (problems.length) {
    throw new ApiError(409, "Some items cannot be rented", problems);
  }

  const reserved = [];
  let order;

  try {
    for (const line of lines) {
      const result = await Book.updateOne(
        { _id: line.book, availableCopies: { $gte: line.quantity } },
        { $inc: { availableCopies: -line.quantity } }
      );

      if (result.modifiedCount === 0) {
        throw new ApiError(409, `"${line.title}" just ran out of stock`);
      }

      reserved.push(line);
    }

    const orderDate = new Date();
    const dueDate = new Date(
      orderDate.getTime() + env.RENTAL_DAYS * 24 * 60 * 60 * 1000
    );

    order = await Order.create({
      user: req.user._id,
      items: lines,
      totalFee: round2(
        lines.reduce(
          (total, line) => total + line.feePerBook * line.quantity,
          0
        )
      ),
      orderDate,
      dueDate
    });
  } catch (err) {
    await Promise.all(
      reserved.map((line) =>
        Book.updateOne(
          { _id: line.book },
          { $inc: { availableCopies: line.quantity } }
        )
      )
    );

    throw err;
  }

  await Cart.updateOne(
    { _id: cart._id },
    { $set: { items: [] } }
  );

  let emailPreviewUrl = null;

  try {
    const { previewUrl } = await sendRentalConfirmation({
      user: req.user,
      order
    });

    order.emailSent = true;
    await order.save();

    emailPreviewUrl = previewUrl;
  } catch (err) {
    console.error("Email failed:", err.message);
  }

  res.status(201).json(
    new ApiResponse(201, "Order placed successfully", {
      order,
      orderId: order.orderId,
      emailSent: order.emailSent,
      ...(emailPreviewUrl && { emailPreviewUrl })
    })
  );
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const { page, limit } = req.validated.query;

  const filter = { user: req.user._id };

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ orderDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter)
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      "Orders retrieved successfully",
      data,
      paginationMeta(page, limit, total)
    )
  );
});

async function findAccessibleOrder(orderId, user) {
  let order = await Order.findOne({ orderId: orderId.toUpperCase() });

  if (!order && mongoose.isValidObjectId(orderId)) {
    order = await Order.findById(orderId);
  }

  const allowed =
    order &&
    (user.role === "admin" || order.user.equals(user._id));

  if (!allowed) {
    throw new ApiError(404, "Order not found");
  }

  return order;
}

export const getOrder = asyncHandler(async (req, res) => {
  const order = await findAccessibleOrder(
    req.validated.params.id,
    req.user
  );

  res.status(200).json(
    new ApiResponse(200, "Order retrieved successfully", {
      order
    })
  );
});

export const returnOrder = asyncHandler(async (req, res) => {
  const order = await findAccessibleOrder(
    req.validated.params.id,
    req.user
  );

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: "rented" },
    {
      status: "returned",
      returnedAt: new Date()
    },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, "This order was already returned");
  }

  await Promise.all(
    updated.items.map((item) =>
      Book.updateOne(
        { _id: item.book },
        { $inc: { availableCopies: item.quantity } }
      )
    )
  );

  res.status(200).json(
    new ApiResponse(200, "Order returned successfully", {
      order: updated
    })
  );
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.validated.query;
  const filter = status ? { status } : {};

  const [data, total] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort({ orderDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, "Orders retrieved successfully", data, paginationMeta({ page, limit, total }))
  );
});