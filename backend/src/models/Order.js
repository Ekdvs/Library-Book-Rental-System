
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { FORMATS } from "../constants.js";

const generateOrderId = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  //const random = randomBytes(3).toString("hex").toUpperCase();

  //return `ORD-${date}-${random}`;
  return `ORD-${date}`;
};

const orderItemSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true
    },
    title: {
      type: String,
      required: true
    },
    author: {
      type: String,
      required: true
    },
    format: {
      type: String,
      enum: FORMATS,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    feePerBook: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: generateOrderId,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    items: {
      type: [orderItemSchema],
      required: true
    },
    totalFee: {
      type: Number,
      required: true,
      min: 0
    },
    orderDate: {
      type: Date,
      default: Date.now
    },
    dueDate: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ["rented", "returned"],
      default: "rented"
    },
    returnedAt: Date,
    emailSent: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc, ret) {
        delete ret._id;
        return ret;
      }
    }
  }
);

orderSchema.virtual("isOverdue").get(function () {
  return this.status === "rented" && this.dueDate < new Date();
});

export const Order = mongoose.model("Order", orderSchema);
