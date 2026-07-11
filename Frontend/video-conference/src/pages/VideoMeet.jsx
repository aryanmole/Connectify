import { io } from "socket.io-client";
import React, { useRef, useState, useEffect, useCallback } from "react";

import "../styles/videomeet.css";
import { useNavigate } from "react-router-dom";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShareIcon from "@mui/icons-material/StopScreenShare";
import ChatIcon from "@mui/icons-material/Chat";
import ParticipantVideo from "../components/ParticipantVideo";
import server from "../environment";

const serverUrl = server;
const SESSION_KEY = "zoom-meeting-session";

const connections = {};

const peerConfigConnections = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

function getMeetingPath() {
  return window.location.pathname;
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession({ username, video, audio }) {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      meetingPath: getMeetingPath(),
      username,
      joined: true,
      video,
      audio,
    })
  );
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function getGridClass(count) {
  if (count <= 0) return "participant-grid--0";
  if (count === 1) return "participant-grid--1";
  if (count === 2) return "participant-grid--2";
  if (count <= 4) return "participant-grid--4";
  if (count <= 6) return "participant-grid--6";
  if (count <= 9) return "participant-grid--9";
  return "participant-grid--many";
}

export default function VideoMeet() {
  const savedSession = readSession();
  const isSameMeeting =
    savedSession?.joined && savedSession.meetingPath === getMeetingPath();

  const socketIdRef = useRef();
  const localVideoRef = useRef();
  const socketRef = useRef();
  const videoRef = useRef([]);

  const [videoAvailable, setVideoAvailable] = useState(true);
  const [audioAvailable, setAudioAvailable] = useState(true);
  const [video, setVideo] = useState(isSameMeeting ? savedSession.video : false);
  const [audio, setAudio] = useState(
    isSameMeeting ? savedSession.audio : undefined
  );
  const [screen, setScreen] = useState();
  const [showModal, setModal] = useState(true);
  const [screenAvailable, setScreenAvailable] = useState();
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [newMessages, setNewMessages] = useState(0);
  const [askForUsername, setAskForUsername] = useState(!isSameMeeting);
  const [username, setUsername] = useState(
    isSameMeeting ? savedSession.username || "" : ""
  );
  const [videos, setVideos] = useState([]);
  const [participantNames, setParticipantNames] = useState({});
  const [activeSpeakerId, setActiveSpeakerId] = useState(null);

  const routeTo = useNavigate();

  const silence = () => {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const dst = oscillator.connect(ctx.createMediaStreamDestination());
    oscillator.start();
    ctx.resume();
    return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
  };

  const black = ({ width = 640, height = 480 } = {}) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    canvas.getContext("2d").fillRect(0, 0, width, height);
    const stream = canvas.captureStream();
    return Object.assign(stream.getVideoTracks()[0], { enabled: false });
  };

  const stopStreamTracks = (stream) => {
    try {
      stream?.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }
  };

  const removeParticipant = useCallback((socketId) => {
    const pc = connections[socketId];
    if (pc) {
      pc.onicecandidate = null;
      pc.onaddstream = null;
      pc.ontrack = null;
      pc.close();
      delete connections[socketId];
    }

    setVideos((prevVideos) => {
      const leaving = prevVideos.find((v) => v.socketId === socketId);
      if (leaving?.stream) {
        stopStreamTracks(leaving.stream);
      }
      const updated = prevVideos.filter((v) => v.socketId !== socketId);
      videoRef.current = updated;
      return updated;
    });

    setParticipantNames((prev) => {
      const next = { ...prev };
      delete next[socketId];
      return next;
    });

    setActiveSpeakerId((prev) => (prev === socketId ? null : prev));
  }, []);

  const cleanupConnections = useCallback(() => {
    Object.keys(connections).forEach((id) => {
      connections[id]?.close();
      delete connections[id];
    });

    videoRef.current.forEach((v) => stopStreamTracks(v.stream));
    setVideos([]);
    videoRef.current = [];

    stopStreamTracks(window.localStream);
    window.localStream = null;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    socketRef.current?.disconnect();
    socketRef.current = null;
  }, []);

  const teardownMeeting = useCallback(() => {
    cleanupConnections();
    clearSession();
  }, [cleanupConnections]);

  const createPeerConnection = useCallback(
    (peerId, shouldCreateOffer) => {
      if (peerId === socketIdRef.current || connections[peerId]) {
        return;
      }

      connections[peerId] = new RTCPeerConnection(peerConfigConnections);

      connections[peerId].onicecandidate = (event) => {
        if (event.candidate !== null) {
          socketRef.current?.emit(
            "signal",
            peerId,
            JSON.stringify({ ice: event.candidate })
          );
        }
      };

      connections[peerId].onaddstream = (event) => {
        const videoExists = videoRef.current.find((v) => v.socketId === peerId);

        if (videoExists) {
          setVideos((prevVideos) => {
            const updatedVideos = prevVideos.map((v) =>
              v.socketId === peerId ? { ...v, stream: event.stream } : v
            );
            videoRef.current = updatedVideos;
            return updatedVideos;
          });
        } else {
          const newVideo = {
            socketId: peerId,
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

      connections[peerId].onconnectionstatechange = () => {
        const state = connections[peerId]?.connectionState;
        if (state === "failed" || state === "disconnected" || state === "closed") {
          removeParticipant(peerId);
        }
      };

      if (window.localStream) {
        connections[peerId].addStream(window.localStream);
      } else {
        const blackSilence = (...args) => new MediaStream([black(...args), silence()]);
        window.localStream = blackSilence();
        connections[peerId].addStream(window.localStream);
      }

      if (shouldCreateOffer) {
        connections[peerId]
          .createOffer()
          .then((description) => connections[peerId].setLocalDescription(description))
          .then(() => {
            socketRef.current?.emit(
              "signal",
              peerId,
              JSON.stringify({ sdp: connections[peerId].localDescription })
            );
          })
          .catch((e) => console.log(e));
      }
    },
    [removeParticipant]
  );

  const gotMessageFromServer = useCallback((fromId, message) => {
    const signal = JSON.parse(message);

    if (fromId === socketIdRef.current || !connections[fromId]) {
      return;
    }

    if (signal.sdp) {
      connections[fromId]
        .setRemoteDescription(new RTCSessionDescription(signal.sdp))
        .then(() => {
          if (signal.sdp.type === "offer") {
            connections[fromId]
              .createAnswer()
              .then((description) => connections[fromId].setLocalDescription(description))
              .then(() => {
                socketRef.current?.emit(
                  "signal",
                  fromId,
                  JSON.stringify({ sdp: connections[fromId].localDescription })
                );
              })
              .catch((e) => console.log(e));
          }
        })
        .catch((e) => console.log(e));
    }

    if (signal.ice) {
      connections[fromId]
        .addIceCandidate(new RTCIceCandidate(signal.ice))
        .catch((e) => console.log(e));
    }
  }, []);

  const addMessage = useCallback((data, sender, socketIdSender) => {
    setMessages((prevMessages) => [...prevMessages, { sender, data }]);
    if (socketIdSender !== socketIdRef.current) {
      setNewMessages((prev) => prev + 1);
    }
  }, []);

  const connectToSocketServer = useCallback(() => {
    if (socketRef.current?.connected) {
      return;
    }

    socketRef.current = io(serverUrl, { transports: ["websocket"], secure: false });

    socketRef.current.on("signal", gotMessageFromServer);
    socketRef.current.on("chat-message", addMessage);
    socketRef.current.on("participant-info", (id, name) => {
      setParticipantNames((prev) => ({ ...prev, [id]: name }));
    });
    socketRef.current.on("user-left", (id) => {
      removeParticipant(id);
    });
    socketRef.current.on("user-joined", (id, clients) => {
      const myId = socketIdRef.current;

      if (id === myId) {
        clients.forEach((peerId) => {
          if (peerId !== myId) {
            createPeerConnection(peerId, true);
          }
        });
      } else if (!connections[id]) {
        createPeerConnection(id, false);
      }
    });

    socketRef.current.on("connect", () => {
      socketRef.current.emit("join-call", getMeetingPath(), username);
      socketIdRef.current = socketRef.current.id;
    });
  }, [username, addMessage, gotMessageFromServer, removeParticipant, createPeerConnection]);

  const getPermissions = async () => {
    try {
      let hasVideo = false;
      let hasAudio = false;

      try {
        const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
        hasVideo = Boolean(videoPermission);
        setVideoAvailable(hasVideo);
        videoPermission.getTracks().forEach((track) => track.stop());
      } catch {
        setVideoAvailable(false);
      }

      try {
        const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
        hasAudio = Boolean(audioPermission);
        setAudioAvailable(hasAudio);
        audioPermission.getTracks().forEach((track) => track.stop());
      } catch {
        setAudioAvailable(false);
      }

      if (navigator.mediaDevices.getDisplayMedia) {
        setScreenAvailable(true);
      } else {
        setScreenAvailable(false);
      }

      if (hasVideo || hasAudio) {
        const userMediaStream = await navigator.mediaDevices.getUserMedia({
          video: hasVideo,
          audio: hasAudio,
        });

        if (userMediaStream) {
          window.localStream = userMediaStream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = userMediaStream;
          }
        }
      }

      if (isSameMeeting) {
        setAskForUsername(false);
        setVideo(savedSession.video ?? hasVideo);
        setAudio(savedSession.audio ?? hasAudio);
        saveSession({
          username: savedSession.username || username,
          video: savedSession.video ?? hasVideo,
          audio: savedSession.audio ?? hasAudio,
        });
        connectToSocketServer();
      }
    } catch (error) {
      console.error("Error getting permissions:", error);
    }
  };

  useEffect(() => {
    getPermissions();
    return () => {
      cleanupConnections();
    };
  }, [cleanupConnections]);

  const getUserMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    for (const id in connections) {
      if (id === socketIdRef.current) continue;

      connections[id].addStream(window.localStream);
      connections[id]
        .createOffer()
        .then((description) => connections[id].setLocalDescription(description))
        .then(() => {
          socketRef.current?.emit(
            "signal",
            id,
            JSON.stringify({ sdp: connections[id].localDescription })
          );
        })
        .catch((e) => console.log(e));
    }

    stream.getTracks().forEach((track) => {
      track.onended = () => {
        setVideo(false);
        setAudio(false);

        try {
          const tracks = localVideoRef.current.srcObject.getTracks();
          tracks.forEach((t) => t.stop());
        } catch (e) {
          console.log(e);
        }

        const blackSilence = (...args) => new MediaStream([black(...args), silence()]);
        window.localStream = blackSilence();
        localVideoRef.current.srcObject = window.localStream;

        for (const id in connections) {
          connections[id].addStream(window.localStream);
          connections[id]
            .createOffer()
            .then((description) => connections[id].setLocalDescription(description))
            .then(() => {
              socketRef.current?.emit(
                "signal",
                id,
                JSON.stringify({ sdp: connections[id].localDescription })
              );
            })
            .catch((e) => console.log(e));
        }
      };
    });
  };

  const getUserMedia = () => {
    if ((video && videoAvailable) || (audio && audioAvailable)) {
      navigator.mediaDevices
        .getUserMedia({ video, audio })
        .then(getUserMediaSuccess)
        .catch((e) => console.log(e));
    } else {
      try {
        const tracks = localVideoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      } catch (e) {
        console.log(e);
      }
    }
  };

  useEffect(() => {
    if (video !== undefined && audio !== undefined && !askForUsername) {
      getUserMedia();
    }
  }, [audio, video, askForUsername]);

  const getMedia = () => {
    setVideo(videoAvailable);
    setAudio(audioAvailable);
    saveSession({ username, video: videoAvailable, audio: audioAvailable });
    connectToSocketServer();
  };

  const connect = () => {
    if (!username.trim()) return;
    setAskForUsername(false);
    getMedia();
  };

  const handleVideo = () => {
    setVideo(!video);
    saveSession({ username, video: !video, audio });
  };

  const handleAudio = () => {
    setAudio(!audio);
    saveSession({ username, video, audio: !audio });
  };

  const getDisplayMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }
    window.localStream = stream;
    localVideoRef.current.srcObject = stream;

    for (const id in connections) {
      if (id === socketIdRef.current) continue;

      connections[id].addStream(window.localStream);
      connections[id]
        .createOffer()
        .then((description) => connections[id].setLocalDescription(description))
        .then(() => {
          socketRef.current?.emit(
            "signal",
            id,
            JSON.stringify({ sdp: connections[id].localDescription })
          );
        })
        .catch((e) => console.log(e));
    }

    stream.getTracks().forEach((track) => {
      track.onended = () => {
        setScreen(false);

        try {
          const tracks = localVideoRef.current.srcObject.getTracks();
          tracks.forEach((t) => t.stop());
        } catch (e) {
          console.log(e);
        }

        const blackSilence = (...args) => new MediaStream([black(...args), silence()]);
        window.localStream = blackSilence();
        localVideoRef.current.srcObject = window.localStream;
        getUserMedia();
      };
    });
  };

  const getDisplayMedia = () => {
    if (screen) {
      if (navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices
          .getDisplayMedia({ video: true, audio: true })
          .then(getDisplayMediaSuccess)
          .catch((e) => console.log(e));
      }
    }
  };

  useEffect(() => {
    if (screen !== undefined) {
      getDisplayMedia();
    }
  }, [screen]);

  const handleScreen = () => {
    setScreen(!screen);
  };

  const sendMessage = () => {
    if (!message.trim()) return;
    socketRef.current?.emit("chat-message", message, username);
    setMessage("");
  };

  const handleCall = () => {
    socketRef.current?.emit("leave-call");
    teardownMeeting();
    routeTo("/home");
  };

  useEffect(() => {
    if (videos.length === 0) {
      setActiveSpeakerId(null);
      return;
    }

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analysers = [];
    let rafId;

    videos.forEach(({ socketId, stream }) => {
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) return;

      try {
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        analysers.push({ socketId, analyser });
      } catch (e) {
        console.log(e);
      }
    });

    const data = new Uint8Array(256);
    let lastSpeaker = null;

    const detect = () => {
      let loudestId = null;
      let loudestLevel = 0;

      analysers.forEach(({ socketId, analyser }) => {
        analyser.getByteFrequencyData(data);
        const level = data.reduce((sum, val) => sum + val, 0) / data.length;
        if (level > 18 && level > loudestLevel) {
          loudestLevel = level;
          loudestId = socketId;
        }
      });

      if (loudestId !== lastSpeaker) {
        lastSpeaker = loudestId;
        setActiveSpeakerId(loudestId);
      }

      rafId = requestAnimationFrame(detect);
    };

    detect();

    return () => {
      cancelAnimationFrame(rafId);
      audioContext.close();
    };
  }, [videos]);

  const localHasVideo =
    video &&
    window.localStream?.getVideoTracks()[0]?.enabled &&
    window.localStream?.getVideoTracks()[0]?.readyState === "live";

  return (
    <div>
      {askForUsername ? (
        <div className="meet-lobby">
          <h2>Enter into lobby</h2>
          <div className="meet-lobby-form">
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-label="Username"
            />
            <button type="button" className="nb-btn" onClick={connect}>
              Connect
            </button>
          </div>
          <div className="meet-lobby-preview">
            <video ref={localVideoRef} autoPlay muted playsInline></video>
          </div>
        </div>
      ) : (
        <div className="meetVideoContainer">
          {showModal ? (
            <div className="chatRoom">
              <div className="chatContainer">
                <h1>Chats</h1>
                <div className="chattingDisplay">
                  {messages.length > 0 ? (
                    messages.map((item, index) => (
                      <div style={{ marginBottom: "1rem" }} key={index}>
                        <p data-sender>{item.sender}</p>
                        <p>{item.data}</p>
                      </div>
                    ))
                  ) : (
                    <p>no messages yet</p>
                  )}
                </div>
                <div className="chattingArea">
                  <input
                    type="text"
                    placeholder="Enter your chat"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    aria-label="Chat message"
                  />
                  <button type="button" className="nb-btn" onClick={sendMessage}>
                    Send
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <div className="buttonContainer">
            <button
              type="button"
              className="nb-meet-btn"
              onClick={handleVideo}
              aria-label={video ? "Turn off camera" : "Turn on camera"}
            >
              {video ? <VideocamIcon /> : <VideocamOffIcon />}
            </button>

            <button
              type="button"
              className="nb-meet-btn nb-meet-btn-end"
              onClick={handleCall}
              aria-label="End call"
            >
              <CallEndIcon />
            </button>

            <button
              type="button"
              className="nb-meet-btn"
              onClick={handleAudio}
              aria-label={audio ? "Mute microphone" : "Unmute microphone"}
            >
              {audio ? <MicIcon /> : <MicOffIcon />}
            </button>

            {screenAvailable ? (
              <button
                type="button"
                className="nb-meet-btn"
                onClick={handleScreen}
                aria-label={screen ? "Stop share" : "Share screen"}
              >
                {screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}
              </button>
            ) : null}

            <button
              type="button"
              className="nb-meet-btn nb-meet-btn-chat"
              onClick={() => setModal(!showModal)}
              aria-label="Toggle chat"
            >
              <ChatIcon />
              {newMessages > 0 && (
                <span className="nb-badge">{newMessages > 999 ? "999+" : newMessages}</span>
              )}
            </button>
          </div>

          <div className="local-participant">
            <div className={`participant-tile participant-tile--local${!localHasVideo ? " participant-tile--avatar-only" : ""}`}>
              <div className="participant-tile__media">
                <video
                  className={`meetUserVideo${localHasVideo ? "" : " participant-tile__video--hidden"}`}
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                />
                {!localHasVideo && (
                  <div
                    className="participant-tile__avatar"
                    style={{
                      backgroundColor: `hsl(${(username.charCodeAt(0) * 17) % 360}, 55%, 45%)`,
                    }}
                  >
                    {(username || "You").slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="participant-tile__footer">
                <span className="participant-tile__name">{username || "You"} (You)</span>
              </div>
            </div>
          </div>

          <div className={`participant-grid ${getGridClass(videos.length)}`}>
            {videos.map((videoItem) => (
              <ParticipantVideo
                key={videoItem.socketId}
                socketId={videoItem.socketId}
                stream={videoItem.stream}
                name={participantNames[videoItem.socketId]}
                isActiveSpeaker={activeSpeakerId === videoItem.socketId}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
