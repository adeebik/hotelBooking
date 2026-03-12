import { Router } from "express";
import { roleAuth } from "../middlewares/role";
import { role } from "../types/types";
import { auth } from "../middlewares/auth";
import { submitReview } from "../controllers/revCont";

const reviewRouter: Router = Router();

reviewRouter.use(auth);
reviewRouter.post("/", roleAuth(role.CUSTOMER), submitReview);

export default reviewRouter;
