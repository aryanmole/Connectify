import httpStatus from "http-status"
import User from "../models/user_model.js";  
import bcrypt, {hash} from "bcrypt"
import Meeting from "../models/meeting.js"
import crypto from "crypto"

const login=async(req,res)=>{
    const {username,password}=req.body;

      if(!username || !password){
            return res.status(400).json({message:"Please provide"});
        }

    try{  

        const user =await User.findOne({username})

        if(!user){
            return res.status(httpStatus.NOT_FOUND).json({message:"User not found"});
        }

        if(await bcrypt.compare(password,user.password)){
            let token=crypto.randomBytes(20).toString("hex") //might give o/p in this format "a3f9c1e4b7d82f6a9c0e1d4b5f7a8c2d3e4f6a1b"

            user.token=token;
            await user.save();
           return res.status(httpStatus.OK).json({ // you can also use res.status(200) , it gives token and user detail in JSON format
                    token: token,
                    user: { name: user.name, username: user.username }
            });
        }

    }catch(e){
        return res.status(httpStatus.UNAUTHORIZED).json({message:`Invalid username or password ${e}`})
    }
}

const register=async(req,res)=>{
    const {name,username,password}=req.body;
    try{
        const existingUser = await User.findOne({username});

        if(existingUser){
            return res.status(httpStatus.FOUND).json({message:"User already existed"});
        }

        const hashpassword=await bcrypt.hash(password,10)
        const newuser =new User({
            name:name,
            username:username,
            password:hashpassword
        });

        await newuser.save();
        res.status(httpStatus.CREATED).json({message:"User registered"});

    }catch(e){
        res.json({message:`Something went wrong ${e}`})
    }
}

const getUserHistory=async(req,res)=>{
    const {token}=req.query; //takes token from user

    try{
        const user=await User.findOne({token:token})
        const meetings=await Meeting.find({user_id:user.username}) //gives all meeting created by user
        res.json(meetings) //sends data to user
    }catch (e){
        res.json({message:`Something went wrong ${e}`})
    }
}

const addToHistory= async(req,res)=>{
    const {token,meeting_code}=req.body;//takes token ,meetingcode from user, verifies it from db then creates new history

    try{
        const user=await User.findOne({token:token});

        const newMeeting=new Meeting({
            user_id:user.username,
            meetingcode:meeting_code
        })
        await newMeeting.save();

        res.status(httpStatus.CREATED).json({message:"added code to history"})
    }catch(e){
         res.json({message:`Something went wrong ${e}`})
    }
}

export {login,register,getUserHistory,addToHistory}