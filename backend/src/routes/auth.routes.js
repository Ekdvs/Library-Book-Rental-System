import { Router } from "express";
import { login, logout, me, register } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import { loginBody, registerBody } from "../validators/auth.js";
import { protect } from "../middleware/auth.js";

const AuthRouter = Router();

AuthRouter.post("/register", validate({ body: registerBody }), register);
AuthRouter.post("/login", validate({ body: loginBody }), login);
AuthRouter.get("/me", protect, me);
AuthRouter.get("/logout", protect, logout);



export default AuthRouter;