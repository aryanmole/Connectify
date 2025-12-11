import React, { useState, useContext } from "react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import withAuth from "../utils/withAuth.jsx";
import {useNavigate} from 'react-router-dom'
import "../App.css"
import { IconButton, TextField } from "@mui/material";
import RestoreIcon from "@mui/icons-material/Restore";
import { Button } from "@mui/material";


function HomeComponent() {

  let navigate=useNavigate();
  const [meetingCode,setMeetingCode]=useState("");

  const {addToUserHistory}=useContext(AuthContext)
  let handleJoinVideoCall=async()=>{
    await addToUserHistory(meetingCode)
    navigate(`/${meetingCode}`)
  }
  return(
    <>
    
    <div className="navBar">
  <h2>Connectify Video-Call</h2>

  <div className="navActions">
    <IconButton onClick={
      ()=>{
        navigate("/history")
      }
    }>
      <RestoreIcon/>
      <p>History</p>
    </IconButton>
    <Button onClick={()=>{
      localStorage.removeItem("token");
      navigate("/auth");
    }}>
      Logout
    </Button>
  </div>
</div>

      <div className="meetContainer">
        <div className="leftPanel">
          <div>
            <h2>Providing quality video call just like quality education</h2>

            <div style={{display:'flex',gap:"10px"}}>
              <TextField onChange={e=> setMeetingCode(e.target.value)} id="outlined-basic" label="Meeting Code" variant="outlined"></TextField>
              <Button onClick={handleJoinVideoCall} variant="contained">Join</Button>
            </div>
          </div>
        </div>

        <div className="rightpanel">
          <img srcSet='/logo4.png' alt=""/>
        </div>
      </div>

    </>
  );
}

export default withAuth(HomeComponent);
