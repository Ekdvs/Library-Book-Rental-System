import { Book } from "../models/Book.js";
import { Cart } from "../models/Cart.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { deleteFile, findFile, openDownload, uploadBuffer } from "../utils/gridfs.js";
import { paginationMeta } from "../utils/pagination.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SORTS = {
    title: { title: 1 },
    "-title": { title: -1 },
    author: { author: 1, title: 1 },
    "-author": { author: -1, title: 1 },
    newest: { createdAt: -1 },
};

// GET /api/books?search=&category=&format=&availability=available&page=1&limit=10
export const listBooks = asyncHandler(async (req, res) => {
    const {
        search,
        category,
        format,
        availability,
        page,
        limit,
        sort
    } = req.validated.query;

    const filter = {};

    if (search) {
        const rx = new RegExp(escapeRegex(search), "i");

        filter.$or = [
            { title: rx },
            { author: rx },
            { description: rx }
        ];
    }

    if (category) filter.category = category;

    if (format) filter.formats = format;

    if (availability === "available") {
        filter.availableCopies = { $gt: 0 };
    }

    const [data, total] = await Promise.all([
        Book.find(filter)
            .sort(SORTS[sort])
            .skip((page - 1) * limit)
            .limit(limit),

        Book.countDocuments(filter)
    ]);

    // No matching books
    if (total === 0) {
        throw new ApiError(
            404,
            search
                ? `No books found matching "${search}"`
                : "No books found matching the selected filters"
        );
    }

    // Requested page is beyond available pages
    if (data.length === 0) {
        throw new ApiError(
            404,
            "No books found on this page"
        );
    }

    res.status(200).json(
        new ApiResponse(
            200,
            "Books retrieved successfully",
            data,
            paginationMeta({ page, limit, total })
        )
    );
});


export const getBook = asyncHandler(async (req, res) => {

    const book = await Book.findById(req.validated.params.id);

    if (!book) throw new ApiError(404, "Book not found");

    res.json(
        new ApiResponse(
            200,
            "Book retrieved successfully",
            { book }
        )
    );
});

// GET /api/books/:id/cover → streams the image out of GridFS
export const getCover = asyncHandler(async (req, res) => {
    const book = await Book.findById(req.validated.params.id).select("coverImage");

    if (!book) throw new ApiError(404, "Book not found");

    const file = await findFile(book.coverImage);
    if (!file) throw new ApiError(404, "Cover image not found");

    res.set({
        "Content-Type": file.contentType || "application/octet-stream",
        "Content-Length": file.length,
        "Cache-Control": "public, max-age=3600",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });

    const stream = openDownload(book.coverImage);
    stream.on("error", () => res.destroy());
    stream.pipe(res);
});

// POST /api/books (admin, multipart/form-data, file field name: "cover")
export const createBook = asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, "Cover image is required (multipart field name: cover)");

    const coverImage = await uploadBuffer({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        contentType: req.file.mimetype,
    });

    try {
        const book = await Book.create({ ...req.validated.body, coverImage });

        res.status(201).json(
            new ApiResponse(
                201,
                "Book created successfully",
                { book }
            )
        );
    } catch (err) {
        await deleteFile(coverImage); // don't leave orphan files
        throw err;
    }
});

// PUT /api/books/:id (admin) cover optional
export const updateBook = asyncHandler(async (req, res) => {
    const book = await Book.findById(req.validated.params.id);

    if (!book) throw new ApiError(404, "Book not found");

    const oldCover = book.coverImage;

    let newCover;

    if (req.file) {
        newCover = await uploadBuffer({
            buffer: req.file.buffer,
            filename: req.file.originalname,
            contentType: req.file.mimetype,
        });
    }

    try {
        Object.assign(book, req.validated.body);

        if (newCover) book.coverImage = newCover;

        await book.save();

    } catch (err) {
        if (newCover) await deleteFile(newCover);
        throw err;
    }

    if (newCover) await deleteFile(oldCover);
    res.json(
        new ApiResponse(
            200,
            "Book updated successfully",
            { book }
        )
    );
});

// DELETE /api/books/:id (admin)
export const deleteBook = asyncHandler(async (req, res) => {
    const book = await Book.findByIdAndDelete(req.validated.params.id);

    if (!book) {
        throw new ApiError(404, "Book not found");
    }

    await deleteFile(book.coverImage);

    await Cart.updateMany(
        {},
        { $pull: { items: { book: book._id } } }
    );

    res.status(200).json(
        new ApiResponse(
            200,
            "Book deleted successfully",
            null
        )
    );
});