const KEY = "guestId";

// Anonymous visitors get a UUID so the server can keep their cart
export function getGuestId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}