import { Router } from "express";
import {
  createBook, deleteBook, getBook, getCover, listBooks, updateBook,
} from "../controllers/book.controller.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { uploadCover } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createBookBody, listBooksQuery, updateBookBody } from "../validators/book.js";
import { idParams } from "../validators/common.js";

const BookRouter = Router();

BookRouter.get("/", validate({ query: listBooksQuery }), listBooks);
BookRouter.get("/:id", validate({ params: idParams }), getBook);
BookRouter.get("/:id/cover", validate({ params: idParams }), getCover);

// multer runs BEFORE validate so text fields in multipart are parsed into req.body
BookRouter.post("/", protect, restrictTo("admin"), uploadCover, validate({ body: createBookBody }), createBook);
BookRouter.put(
  "/:id",
  protect, restrictTo("admin"), uploadCover,
  validate({ params: idParams, body: updateBookBody }),
  updateBook
);
BookRouter.delete("/:id", protect, restrictTo("admin"), validate({ params: idParams }), deleteBook);

export default BookRouter;