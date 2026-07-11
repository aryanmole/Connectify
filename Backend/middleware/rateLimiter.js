import rateLimit from "express-rate-limit";
import {RedisStore} from 'rate-limit-redis'

export const registerLimiter=rateLimit({
    windowMs:15*60*1000,
    max:150,
    standardHeaders:true,
    legacyHeaders:false,
    message:{
        success:false,
        message:"Too many register attempts. Please try again after 15 minutes."
    }
})

export const loginLimiter=rateLimit({
    windowMs:60*1000*15,
    max:150,
    standardHeaders:true,
    legacyHeaders:false,
    message:{
        success:false,
        message:"Too many register attempts. Please try again after 15 minutes."
    }
})