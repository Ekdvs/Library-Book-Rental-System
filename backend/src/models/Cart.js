
import mongoose from "mongoose";
import { FORMATS } from "../constants.js";

const cartItemSchema = new mongoose.Schema({
    book: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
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
    }
});

const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            unique: true,
            sparse: true
        },
        guestId: {
            type: String,
            unique: true,
            sparse: true
        },
        items: [cartItemSchema]
    },
    { timestamps: true }
);

// Delete abandoned guest carts after 30 days
cartSchema.index(
    { updatedAt: 1 },
    {
        expireAfterSeconds: 60 * 60 * 24 * 30,
        partialFilterExpression: {
            guestId: { $exists: true }
        }
    }
);

// A cart must belong to either a user or a guest
cartSchema.pre("validate", function () {
    if (!this.user && !this.guestId) {
        this.invalidate("user", "A user or guest ID is required");
    }

    if (this.user && this.guestId) {
        this.invalidate("guestId", "A cart cannot belong to both a user and a guest");
    }
});

export const Cart = mongoose.model("Cart", cartSchema);
