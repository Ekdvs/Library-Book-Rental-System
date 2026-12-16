import mongoose from "mongoose";
import { connectDB, getBucket } from "../config/db.js";
import { Book } from "../models/Book.js";
import { Cart } from "../models/Cart.js";
import { Order } from "../models/Order.js";
import { uploadBuffer } from "../utils/gridfs.js";
import { books } from "./books.js";
import User from "../models/User.js";

const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function wrap(text, max = 16) {
  const lines = [];
  let cur = "";
  for (const w of text.split(" ")) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 6);
}

function makeCoverSvg(book, index) {
  const hue = (index * 47) % 360;
  const title = wrap(book.title)
    .map((line, i) => `<text x="150" y="${150 + i * 36}" font-size="28" font-weight="bold" text-anchor="middle" fill="#fff" font-family="Georgia,serif">${esc(line)}</text>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450">
  <rect width="300" height="450" fill="hsl(${hue},55%,32%)"/>
  <rect x="16" y="16" width="268" height="418" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="3"/>
  <text x="150" y="60" font-size="14" text-anchor="middle" fill="#fff" fill-opacity="0.8" font-family="Arial,sans-serif">${esc(book.category.toUpperCase())}</text>
  ${title}
  <text x="150" y="405" font-size="16" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">${esc(book.author.slice(0, 32))}</text>
</svg>`;
}

async function run() {
  await connectDB();

  await Promise.all([Book.deleteMany({}), Cart.deleteMany({}), Order.deleteMany({})]);
  try {
    await getBucket().drop(); // wipe old covers
  } catch {
    /* nothing to drop */
  }

  await User.deleteMany({ email: { $in: ["admin@library.com", "demo@library.com"] } });
  await User.create([
    { name: "Admin", email: "admin@library.com", password: "Admin1234", role: "admin" },
    { name: "Demo User", email: "demo@library.com", password: "Demo1234", role: "user" },
  ]);

  for (const [i, b] of books.entries()) {
    const coverImage = await uploadBuffer({
      buffer: Buffer.from(makeCoverSvg(b, i)),
      filename: `${b.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`,
      contentType: "image/svg+xml",
    });
    await Book.create({ ...b, coverImage });
  }

  console.log(`🌱 Seeded ${books.length} books + 2 users`);
  console.log("   admin@library.com / Admin1234  (admin)");
  console.log("   demo@library.com  / Demo1234   (user)");
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});