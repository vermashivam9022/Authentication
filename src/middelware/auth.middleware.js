import jwt from "jsonwebtoken";

function authMiddelware(req,res,next)
{
    const token=req.headers.authorization?.split(" ")[1];  //access token is sent in header as "Bearer token"

    if(!token)
    {
        return res.status(401).json({message:"Access token not found"});
    }

    try
    {
        const decoded=jwt.verify(token,process.env.JWT_SECRET); 

        req.userId=decoded.id;
        next();
    }
    catch(err)
    {
        return res.status(401).json({message:err}); //token expired or invalid
    }
}

export default authMiddelware;