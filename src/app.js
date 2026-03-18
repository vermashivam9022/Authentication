import express from 'express';
import morgan from 'morgan'
import authRoutes from './routes/auth.routes.js'
import cookieParser from 'cookie-parser';

const app=express();

app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));     // to know which req come to server


app.use('/api/auth',authRoutes);


     



export default app;