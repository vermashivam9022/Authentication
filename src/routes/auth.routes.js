import express from 'express';
import authController from '../controller/auth.controller.js';
import authMiddelware from '../middelware/auth.middleware.js';

const authRouter=express.Router();


authRouter.post('/register',authController.register);

authRouter.post('/login',authController.login);

authRouter.post('/logout',authMiddelware,authController.logout);

authRouter.post('/logout-all',authMiddelware,authController.logoutAll);

authRouter.get('/profile',authMiddelware,authController.profile);

authRouter.get('/refresh-token',authController.refreshToken);


export default authRouter;