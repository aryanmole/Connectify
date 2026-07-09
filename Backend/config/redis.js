import {createClient} from 'redis'

const redisClient=createClient({
    url:process.env.REDIS_URL 
})


redisClient.on('error',(err)=>{
    console.log(`Redis client error:`,err.message)
})

export const connectRedis=async()=>{
    if(redisClient.isOpen){
        return redisClient
    } 

    try{
        await redisClient.connect()
        console.log("redis connected")
    }catch(err){
        console.log(`Redis unavailable, running without cache:`,err.message)
    }

    return redisClient
}

export default redisClient