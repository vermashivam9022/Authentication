import mongoose from "mongoose";


const connectDb=async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URL,{
            dbName:"Authentication"
        })

        console.log('connected to database successfully...')
    }
    catch(error)
    {
        console.log('error:', error);
    }
}


export default connectDb;