import { Router } from "express";
import { auth } from "../middlewares/auth";
import { roleAuth } from "../middlewares/role";
import { role } from "../types/types";
import { allHotels, create, hotelInfo, rooms } from "../controllers/hotelCont";

const hotelRouter: Router = Router();
hotelRouter.use(auth);

hotelRouter.post("/", roleAuth(role.OWNER), create);
hotelRouter.post("/:hotelId/rooms", roleAuth(role.OWNER), rooms);
hotelRouter.get("/", allHotels);
hotelRouter.get("/:hotelId", hotelInfo);

export default hotelRouter;
