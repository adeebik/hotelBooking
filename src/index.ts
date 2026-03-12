import express from "express";
import authRouter from "./routers/authRoute";
import hotelRouter from "./routers/hotelRoute";
import bookingRouter from "./routers/bookingRoute";
import reviewRouter from "./routers/reviewRoute";
const app = express();

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/hotels", hotelRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/reviews", reviewRouter);

app.listen(3000);
