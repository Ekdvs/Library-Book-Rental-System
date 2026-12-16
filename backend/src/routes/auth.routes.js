import { Router } from "express";
import { login, register } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import { loginBody, registerBody } from "../validators/auth.js";

const AuthRouter = Router();

AuthRouter.post("/register", validate({ body: registerBody }), register);
AuthRouter.post("/login", validate({ body: loginBody }), login);


export default AuthRouter;