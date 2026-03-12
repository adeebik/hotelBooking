import { Router } from "express";
import { auth } from "../middlewares/auth";
import { roleAuth } from "../middlewares/role";
import { role } from "../types/types";
import { cancel, createBookings, getBookings } from "../controllers/bookCont";

const bookingRouter:Router = Router()

bookingRouter.use(auth);

bookingRouter.post("/", roleAuth(role.CUSTOMER), createBookings)
bookingRouter.get('/', roleAuth(role.CUSTOMER), getBookings)
bookingRouter.put('/:bookingId/cancel', roleAuth(role.CUSTOMER), cancel)

export default bookingRouter