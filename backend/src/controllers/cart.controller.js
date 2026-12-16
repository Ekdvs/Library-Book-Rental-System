
import { env } from "../config/env.js";
import { MAX_QTY_PER_ITEM } from "../constants.js";
import { Book } from "../models/Book.js";
import { Cart } from "../models/Cart.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { round2 } from "../utils/money.js";
import { guestIdSchema } from "../validators/cart.js";

const loadCart = (owner) =>
    Cart.findOneAndUpdate(
        owner,
        { $setOnInsert: { items: [] } },
        { new: true, upsert: true }
    );

async function present(cart) {
    await cart.populate("items.book");

    const fee = env.RENTAL_FEE_PER_BOOK;

    const items = cart.items
        .filter((i) => i.book)
        .map((i) => ({
            id: i.id,
            book: i.book,
            format: i.format,
            quantity: i.quantity,
            feePerBook: fee,
            subtotal: round2(fee * i.quantity),
            inStock: i.book.availableCopies >= i.quantity
        }));

    return {
        cart: {
            id: cart.id,
            items,
            totalItems: items.reduce((s, i) => s + i.quantity, 0),
            totalFee: round2(items.reduce((s, i) => s + i.subtotal, 0))
        }
    };
}

function assertQuantity(book, qty) {
    if (book.availableCopies === 0) {
        throw new ApiError(400, `"${book.title}" is currently out of stock`);
    }

    if (qty > MAX_QTY_PER_ITEM) {
        throw new ApiError(
            400,
            `You can rent at most ${MAX_QTY_PER_ITEM} copies of one item`
        );
    }

    if (qty > book.availableCopies) {
        throw new ApiError(
            400,
            `Only ${book.availableCopies} copies of "${book.title}" are available`
        );
    }
}

export const getCart = asyncHandler(async (req, res) => {
    const cart = await loadCart(req.cartOwner);

    res.status(200).json(
        new ApiResponse(
            200,
            "Cart retrieved successfully",
            await present(cart)
        )
    );
});

export const addItem = asyncHandler(async (req, res) => {
    const { bookId, format, quantity } = req.validated.body;

    const book = await Book.findById(bookId);

    if (!book) {
        throw new ApiError(404, "Book not found");
    }

    if (!book.formats.includes(format)) {
        throw new ApiError(
            400,
            `"${book.title}" is not available as ${format}`
        );
    }

    const cart = await loadCart(req.cartOwner);

    const existing = cart.items.find(
        (i) => i.book.toString() === book.id && i.format === format
    );

    const newQty = (existing?.quantity ?? 0) + quantity;

    assertQuantity(book, newQty);

    if (existing) {
        existing.quantity = newQty;
    } else {
        cart.items.push({
            book: book._id,
            format,
            quantity
        });
    }

    await cart.save();

    res.status(201).json(
        new ApiResponse(
            201,
            "Book added to cart successfully",
            await present(cart)
        )
    );
});

export const updateItem = asyncHandler(async (req, res) => {
    const { itemId } = req.validated.params;
    const { quantity } = req.validated.body;

    const cart = await loadCart(req.cartOwner);
    const item = cart.items.id(itemId);

    if (!item) {
        throw new ApiError(404, "Cart item not found");
    }

    const book = await Book.findById(item.book);

    if (!book) {
        cart.items.pull({ _id: itemId });
        await cart.save();

        throw new ApiError(
            404,
            "This book is no longer in the catalog and was removed from your cart"
        );
    }

    assertQuantity(book, quantity);

    item.quantity = quantity;

    await cart.save();

    res.status(200).json(
        new ApiResponse(
            200,
            "Cart item updated successfully",
            await present(cart)
        )
    );
});

export const removeItem = asyncHandler(async (req, res) => {
    const { itemId } = req.validated.params;

    const cart = await loadCart(req.cartOwner);

    if (!cart.items.id(itemId)) {
        throw new ApiError(404, "Cart item not found");
    }

    cart.items.pull({ _id: itemId });

    await cart.save();

    res.status(200).json(
        new ApiResponse(
            200,
            "Cart item removed successfully",
            await present(cart)
        )
    );
});

export const clearCart = asyncHandler(async (req, res) => {
    const cart = await loadCart(req.cartOwner);

    cart.items = [];

    await cart.save();

    res.status(200).json(
        new ApiResponse(
            200,
            "Cart cleared successfully",
            await present(cart)
        )
    );
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
    const parsed = guestIdSchema.safeParse(req.headers["x-guest-id"]);

    if (!parsed.success) {
        throw new ApiError(
            400,
            "Send a valid UUID in the x-guest-id header"
        );
    }

    const guestCart = await Cart.findOne({
        guestId: parsed.data
    });

    const userCart = await loadCart({
        user: req.user._id
    });

    if (guestCart) {
        for (const gi of guestCart.items) {
            const book = await Book.findById(gi.book);

            if (!book || !book.formats.includes(gi.format)) {
                continue;
            }

            const existing = userCart.items.find(
                (i) => i.book.equals(gi.book) && i.format === gi.format
            );

            const cap = Math.min(
                MAX_QTY_PER_ITEM,
                book.availableCopies
            );

            const qty = Math.min(
                (existing?.quantity ?? 0) + gi.quantity,
                cap
            );

            if (qty < 1) {
                continue;
            }

            if (existing) {
                existing.quantity = qty;
            } else {
                userCart.items.push({
                    book: book._id,
                    format: gi.format,
                    quantity: qty
                });
            }
        }

        await userCart.save();
        await guestCart.deleteOne();
    }

    res.status(200).json(
        new ApiResponse(
            200,
            "Guest cart merged successfully",
            await present(userCart)
        )
    );
});
