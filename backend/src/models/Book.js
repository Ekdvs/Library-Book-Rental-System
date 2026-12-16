import mongoose from "mongoose";
import { CATEGORIES, FORMATS } from "../constants.js";

const bookSchema = new mongoose.Schema(
  {
    title: { 
        type: String, 
        required: true, 
        trim: true, 
        maxlength: 200 
    },

    author: { 
        type: String, 
        required: true, 
        trim: true, 
        maxlength: 120 
    },
    description: { 
        type: String, 
        required: true, 
        trim: true, 
        maxlength: 2000 
    },

    category: { 
        type: String, 
        enum: CATEGORIES, 
        required: true, 
        index: true 
    },

    formats: {
      type: [
        { type: String, 
            enum: FORMATS 
        }
    ],
      validate: [(v) => v.length > 0, "At least one format is required"],
      index: true,
    },

    availableCopies: { 
        type: Number, 
        required: true, 
        min: 0, 
        default: 0 
    },
    coverImage: { 
        type: mongoose.Schema.Types.ObjectId, 
        required: true }, // GridFS file id
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc, ret) {
        delete ret._id;
        delete ret.coverImage;
        return ret;
      },
    },
  }
);

bookSchema.virtual("coverUrl").get(function () {
  return `/api/books/${this._id}/cover`;
});

export const Book = mongoose.model("Book", bookSchema);