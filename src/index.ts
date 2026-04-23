import express from "express";
import cors from "cors";
import authRouter from "./routers/authRoute";
import hotelRouter from "./routers/hotelRoute";
import bookingRouter from "./routers/bookingRoute";
import reviewRouter from "./routers/reviewRoute";
const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/hotels", hotelRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use("/api/v1/reviews", reviewRouter);

app.listen(3001, () => console.log('Backend running on port 3001'));
