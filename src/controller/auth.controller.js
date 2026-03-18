import userModel from "../model/users.model.js";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import sessionModel from "../model/session.model.js";

async function register(req,res)
{
    const {name,email,password}=req.body;

    const isUserExist=await userModel.findOne(
        {
            $or:[
                {name:name},
                {email:email}
            ]
        }
    );

    if(isUserExist)
    {
        return res.status(409).json({message:"User already exist"});
    }

    const hashedPassword=await bcrypt.hash(password,10);

    const user=await userModel.create({
        name:name,
        email:email,
        password:hashedPassword
    });


    return res.status(201).json({message:"User created successfully",user});
}

async function login(req,res)
{
    const {email,password}=req.body;

    const user=await userModel.findOne({email:email});

    if(!user)
    {
        return res.status(400).json({message:"Invalid email or password"});
    }

    const isPasswordMatch=await bcrypt.compare(password,user.password);

    if(!isPasswordMatch)
    {
        return res.status(400).json({message:"Invalid email or password"});
    }

   
    // 1. create dummy session first
    const session = await sessionModel.create({
        userId:user._id,
        refreshTokenHash:"dummy", // temporary
        ip:req.ip,
        userAgent:req.headers['user-agent'],
    });

    // 2. create refresh token with sessionId
    const refreshToken = jwt.sign(
        { id:user._id, sessionId:session._id },
        process.env.JWT_SECRET,
        { expiresIn:'7d' }
    );

    // 3. hash it
    const refreshTokenHash = await bcrypt.hash(refreshToken,10);

    // 4. update session
    session.refreshTokenHash = refreshTokenHash;
    await session.save();

    res.cookie('refreshToken',refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:'strict',
        maxAge:7*24*60*60*1000 //7 days
    });


    const accessToken=jwt.sign({id:user._id,sessionId:session._id},process.env.JWT_SECRET,{expiresIn:'15m'});


    return res.status(200).json({message:"Login successful",user,accessToken});
}

async function refreshToken(req,res)
{
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({message:"Unauthorized: Refresh token not found"});
    }

    try{
        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

        const session = await sessionModel.findOne({
            _id: decoded.sessionId,
            revoked:false
        });

        if(!session){
            return res.status(401).json({message:"Invalid session/ Already logout"});
        }

        const isMatch = await bcrypt.compare(
            refreshToken,
            session.refreshTokenHash
        );

        if(!isMatch){
            return res.status(401).json({message:"Invalid token"});
        }

        const accessToken = jwt.sign(
            { id:decoded.id, sessionId:session._id },
            process.env.JWT_SECRET,
            { expiresIn:'15m' }
        );

        const newRefreshToken = jwt.sign(
            { id:decoded.id, sessionId:session._id },
            process.env.JWT_SECRET,
            { expiresIn:'7d' }
        );

        const newHash = await bcrypt.hash(newRefreshToken,10);
        session.refreshTokenHash = newHash;
        await session.save();

        res.cookie('refreshToken', newRefreshToken,{
            httpOnly:true,
            secure:true,
            sameSite:'strict',
            maxAge:7*24*60*60*1000
        });

        return res.status(200).json({
            message:"Token refreshed",
            accessToken
        });

    }catch(err){
        return res.status(401).json({message:"Invalid or expired token"});
    }
}

async function logout(req,res)
{
    const refreshToken=req.cookies.refreshToken;

    if(!refreshToken)
    {
        return res.status(401).json({message:"Unauthorized: Refresh token not found"});
    }


    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    const session = await sessionModel.findById(decoded.sessionId);

    if(!session)
    {
         return res.status(401).json({message:"Unauthorized: Invalid refresh token"}); 
    } 
    
    session.revoked=true; 
    await session.save();


    res.clearCookie('refreshToken');
    return res.status(200).json({message:"Logout successful"});
}

async function logoutAll(req,res)
{
    const refreshToken=req.cookies.refreshToken;

    if(!refreshToken)
    {
        return res.status(401).json({message:"Unauthorized: Refresh token not found"});
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    await sessionModel.updateMany(
        { userId:decoded.id },
        { revoked:true }
    );

    res.clearCookie('refreshToken');
    return res.status(200).json({message:"Logout from all devices successful"});    
}

async function profile(req,res)
{
    const user=await userModel.findById(req.userId).select('-password');

    if(!user)
    {
        return res.status(404).json({message:"User not found"});
    }

    return res.status(200).json({message:"User profile",user});
}

export default {register,login,logout,profile,refreshToken,logoutAll};