import mongoose, {Schema} from "mongoose";

const meetingschema=new mongoose.Schema({
    user_id:{
        type:String,

    },
    meetingcode:{
        type:String,
        required:true
    },
    Date:{
         type:Date,
         default:Date.now,
         required:true
    }
})

const Meeting=mongoose.model("Meeting",meetingschema)
export default Meeting;