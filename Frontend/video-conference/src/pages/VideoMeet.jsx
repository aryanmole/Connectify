import { io } from "socket.io-client";
import React, { useRef, useState, useEffect } from 'react';

import '../styles/videomeet.css';
import { useNavigate } from "react-router-dom";
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';


const serverUrl = "http://localhost:8000";
var connections = {};

const peerConfigConnections = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
  ],
};

export default function VideoMeet() {
  let socketIdRef = useRef();
  let localVideoRef = useRef();
   const socketRef = useRef(); 

  let [videoAvailable, setVideoAvailable] = useState(true);
  let [audioAvailable, setAudioAvailable] = useState(true); 
 let [video, setVideo] = useState(false);
  let [audio, setAudio] = useState();
  let [screen, setScreen] = useState();
let [showModal, setModal] = useState(true);
  let [screenAvailable, setScreenAvailable] = useState();
  let [messages, setMessages] = useState([]);
  let [message, setMessage] = useState("");
  let [newMessages, setNewMessages] = useState(3);
  let [askForUsername, setAskForUsername] = useState(true);
  let [username, setUsername] = useState("");

  const videoRef = useRef([]);
  let [videos, setVideos] = useState([]);

  const getPermissions = async () => {
    try{
        const videoPermission= await navigator.mediaDevices.getUserMedia({video:true})

        if(videoPermission){
            setVideoAvailable(true);
        }else{
            setVideoAvailable(false);
        }

          const audioPermission= await navigator.mediaDevices.getUserMedia({audio:true})

        if(audioPermission){
            setAudioAvailable(true);
        }else{
            setAudioAvailable(false);
        }

        if(navigator.mediaDevices.getDisplayMedia){
            setScreenAvailable(true);
        } else{
            setScreenAvailable(false);
        }


        if(videoAvailable || audioAvailable){
            const userMediaStream = await navigator.mediaDevices.getUserMedia({
                video: videoAvailable,
                audio: audioAvailable
            });

            if(userMediaStream){
                window.localStream = userMediaStream;
                if(localVideoRef.current){
                    localVideoRef.current.srcObject = userMediaStream;
                }
            }
        }

    }catch (error) {
        console.error("Error getting permissions:", error);

    }
  }

  useEffect(() => {
    getPermissions();
  },[]);

const addMessage = (data, sender, socketIdSender) => {
  setMessages((prevMessages) => [
    ...prevMessages,
    { sender: sender, data: data }
  ]);
  if (socketIdSender !== socketIdRef.current) {
    setNewMessages((prevNewMessages) => prevNewMessages + 1);
  }
};


  let silence=()=>{
    let ctx=new AudioContext();
    let oscillator=ctx.createOscillator();

    let dst=oscillator.connect(ctx.createMediaStreamDestination());

    oscillator.start();
    ctx.resume()
    return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
  }

  let black=({width=640,height=480})=>{
    let canvas=Object.assign(document.createElement("canvas"),{width,height})

    canvas.getContext('2d').fillRect(0,0,width,height);
    let stream=canvas.captureStream();
    return Object.assign(stream.getVideoTracks()[0],{enabled:false});
  }

  let getUserMediaSuccess=(stream)=>{
        try{

          window.localStream.getTracks().forEach(track=>track.stop());

        }catch(e){
            console.log(e);
        }

        window.localStream=stream;
        localVideoRef.current.srcObject=stream;

        for(let id in connections){
          if(id===socketIdRef.current) continue;

          connections[id].addStream(window.localStream);
          connections[id].createOffer().then((description)=>{
            connections[id].setLocalDescription(description)
            .then(()=>{
              socketRef.current.emit("signal",id,JSON.stringify({'sdp':connections[id].localDescription}));
            })
            .catch(e=> console.log(e))
          })
        }

        stream.getTracks().forEach(track=>track.onended=()=>{
          setVideo(false);
          setAudio(false);

          try{
            let tracks=localVideoRef.current.srcObject.getTracks();
            tracks.forEach((track)=>track.stop());
          }catch(e){console.log(e)}

             let blackSilence=(...args)=> new MediaStream([black(...args),silence()]);
          window.localStream=blackSilence();
          localVideoRef.current.srcObject=window.localStream;


          for(let id in connections){
            connections[id].addStream(window.localStream);
            connections[id].createOffer().then((description)=>{
              connections[id].setLocalDescription(description)
              .then(()=>{
                socketRef.current.emit("signal",id,JSON.stringify({'sdp':connections[id].localDescription}));
              })
              .catch(e=> console.log(e))
            })
          }


        })
  }

  let getUserMedia=()=>{
    if((video && videoAvailable) ||  (audio && audioAvailable)){
        navigator.mediaDevices.getUserMedia({video: video, audio: audio})
        .then(getUserMediaSuccess)
        .then((stream)=>{})
        .catch((e)=>console.log(e))
    }else{
        try{
            let tracks=localVideoRef.current.srcObject.getTracks();
            tracks.forEach((track)=>track.stop());
        }catch(e){

        }
    }
  }

  useEffect(() => {
        if(video!==undefined && audio!==undefined){
            getUserMedia();
        }
  },[audio,video])

  let gotMessageFromServer=(fromId, message)=>{
      var signal=JSON.parse(message);

      if(fromId!==socketIdRef.current){
        if(signal.sdp){
          connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(()=>{
            if(signal.sdp.type==="offer"){
              connections[fromId].createAnswer().then((description)=>{
                connections[fromId].setLocalDescription(description).then(()=>{
                  socketRef.current.emit("signal",fromId,JSON.stringify({'sdp':connections[fromId].localDescription}));
                }).catch((e)=>console.log(e))
              }).catch((e)=>console.log(e))
            }
          }).catch((e)=>console.log(e))
        }
        if(signal.ice){
          connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch((e)=>console.log(e));
        }
      }
  }

 let connectToSocketServer = () => {
  socketRef.current = io(serverUrl, { transports: ["websocket"], secure: false });

  socketRef.current.on('signal',gotMessageFromServer); 

  socketRef.current.on("connect", () => {
    socketRef.current.emit("join-call",window.location.href);

    socketIdRef.current=socketRef.current.id;

    socketRef.current.on("chat-message",addMessage)

    socketRef.current.on("user-left",(id)=>{
        setVideos(prevVideos => prevVideos.filter(video => video.socketId !== id));

    })

    socketRef.current.on("user-joined", (id, client) => {
  client.forEach((socketListId) => {
    connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

    // ICE candidate handling
    connections[socketListId].onicecandidate = (event) => {
      if (event.candidate !== null) {
        socketRef.current.emit(
          "signal",
          socketListId,
          JSON.stringify({ ice: event.candidate })
        );
      }
    };

    // Remote stream handling
    connections[socketListId].onaddstream = (event) => {
      let videoExists = videoRef.current.find(
        (video) => video.socketId === socketListId
      );

      if (videoExists) {
        // update existing video stream
        setVideos((prevVideos) => {
          const updatedVideos = prevVideos.map((video) =>
            video.socketId === socketListId
              ? { ...video, stream: event.stream }
              : video
          );
          videoRef.current = updatedVideos;
          return updatedVideos;
        });
      } else {
        // add new video stream
        let newVideo = {
          socketId: socketListId,
          stream: event.stream,
          autoplay: true,
          playsinline: true,
        };
        setVideos((prevVideos) => {
          const updatedVideos = [...prevVideos, newVideo];
          videoRef.current = updatedVideos;
          return updatedVideos;
        });
      }
    };

    // Add local stream (or black/silence stream if none)
    if (window.localStream !== undefined && window.localStream !== null) {
      connections[socketListId].addStream(window.localStream);
    } else {
      let blackSilence = (...args) =>
        new MediaStream([black(...args), silence()]);
      window.localStream = blackSilence();
      connections[socketListId].addStream(window.localStream);
    }
  });

  // Create offer for new peers (except self)
  if (id === socketIdRef.current) {
    for (let id2 in connections) {
      if (id2 === socketIdRef.current) continue;

      try {
        connections[id2].addStream(window.localStream);
      } catch (e) {
        console.log(e);
      }

      connections[id2]
        .createOffer()
        .then((description) => {
          return connections[id2].setLocalDescription(description);
        })
        .then(() => {
          socketRef.current.emit(
            "signal",
            id2,
            JSON.stringify({ sdp: connections[id2].localDescription })
          );
        })
        .catch((e) => console.log(e));
    }
  }
});


  })

};



  let getMedia=()=>{
    setVideo(videoAvailable);
    setAudio(audioAvailable);
    
   connectToSocketServer();
  }

  let connect=()=>{
    setAskForUsername(false);
    getMedia();
  }

  let handleVideo=()=>{
    setVideo(!video)
  }

  let handleAudio=()=>{
    setAudio(!audio);
  }

  let getDisplayMediaSuccess=(stream)=>{
    try{
      window.localStream.getTracks().forEach(track=>track.stop())
    }catch(e){
      console.log(e);
    }
    window.localStream=stream;
    localVideoRef.current.srcObject=stream;

    for(let id in connections){
      if(id===socketIdRef.current) continue;

      connections[id].addStream(window.localStream);
      connections[id].createOffer().then((description)=>[
        connections[id].setLocalDescription(description)
        .then(()=>{
          socketRef.current.emit("signal",id,JSON.stringify({'sdp':connections[id].localDescription}));
        })
        .catch(e=> console.log(e))
      ])
    }

    stream.getTracks().forEach(track=>track.onended=()=>{
          setScreen(false);

          try{
            let tracks=localVideoRef.current.srcObject.getTracks();
            tracks.forEach((track)=>track.stop());
          }catch(e){console.log(e)}

             let blackSilence=(...args)=> new MediaStream([black(...args),silence()]);
          window.localStream=blackSilence();
          localVideoRef.current.srcObject=window.localStream;

        getUserMedia();
        })
  }

  let getDisplayMedia=()=>{
    if(screen){
      if(navigator.mediaDevices.getDisplayMedia){
        navigator.mediaDevices.getDisplayMedia({video:true,audio:true})
        .then(getDisplayMediaSuccess)
        .then((stream)=>{ })
        .catch((e)=>console.log(e))
      }
    }
  }

  useEffect(()=>{
    if(screen !==undefined){
      getDisplayMedia()
    }
  },[screen])

  let handleScreen=()=>{
    setScreen(!screen);
  }

  let sendMessage=()=>{
    socketRef.current.emit("chat-message",message,username);
    setMessage("");
  }
  let routeTo=useNavigate();

  let handlecall=()=>{
    try{
      let tracks=localVideoRef.current.srcObject.getTracks();
      tracks.forEach(track=>track.stop())
    }catch(e){
        console.log(e);
    }
    routeTo("/home")
  }

   return (
    <div>
      
      {askForUsername  === true ?
      
      <div className="meet-lobby">
      <h2>Enter into lobby</h2>
        <div className="meet-lobby-form">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            aria-label="Username"
          />
          <button type="button" className="nb-btn" onClick={connect}>Connect</button>
        </div>
        <div className="meet-lobby-preview">
            <video ref={localVideoRef} autoPlay muted playsInline></video>
        </div>
      </div> : 
      
      <div className='meetVideoContainer'>

        {showModal ?   <div className='chatRoom'>
          

          <div className='chatContainer'>
            <h1>Chats</h1>

            <div className='chattingDisplay'>
              {messages.length>0 ? messages.map((item,index)=>{
                return(
                  <div style={{ marginBottom: "1rem" }} key={index}>
                    <p data-sender>{item.sender}</p>
                    <p>{item.data}</p>
                  </div>
              )
              }) : <p>no messages yet</p>}
            </div>

            <div className='chattingArea'>
                <input
                  type="text"
                  placeholder="Enter your chat"
                  value={message}
                  onChange={(e)=>setMessage(e.target.value)}
                  aria-label="Chat message"
                />
                <button type="button" className="nb-btn" onClick={sendMessage}>Send</button>
            </div>
          </div>

        </div> : <></>}

        <div className="buttonContainer">
              <button type="button" className="nb-meet-btn" onClick={handleVideo} aria-label={video ? "Turn off camera" : "Turn on camera"}>
                  {(video === true) ? <VideocamIcon /> : <VideocamOffIcon />}
              </button>

              <button type="button" className="nb-meet-btn nb-meet-btn-end" onClick={handlecall} aria-label="End call">
                 <CallEndIcon />
              </button>

              <button type="button" className="nb-meet-btn" onClick={handleAudio} aria-label={audio ? "Mute microphone" : "Unmute microphone"}>
                 {audio === true ? <MicIcon /> : <MicOffIcon />}
              </button>

              {screenAvailable === true ? (
              <button type="button" className="nb-meet-btn" onClick={handleScreen} aria-label={screen ? "Stop share" : "Share screen"}>
                {screen === true ? <StopScreenShareIcon /> : <ScreenShareIcon />}
              </button>
              ) : null}

              <button type="button" className="nb-meet-btn nb-meet-btn-chat" onClick={()=> setModal(!showModal)} aria-label="Toggle chat">
                 <ChatIcon />
                 {newMessages > 0 && <span className="nb-badge">{newMessages > 999 ? "999+" : newMessages}</span>}
              </button>
        </div>
      
      <video className='meetUserVideo' ref={localVideoRef} autoPlay muted></video>
      
      <div  className='conferenceView'>
      {videos.map((video)=>(
        <div key={video.socketId}>
              

              <video 
              
              data-socket={video.socketId}
              ref={ref=>{
                if(ref && video.stream){
                  ref.srcObject=video.stream;
                }
              }}
              autoPlay>

              </video>
        </div>
      ))

      }
      </div>
      </div>
    
    }
    </div>
  );
}
