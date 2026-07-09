import React, { useEffect, useRef, useState } from "react";

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function hashColor(name) {
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 55%, 45%)`;
}

export default function ParticipantVideo({ socketId, stream, name, isActiveSpeaker }) {
  const videoRef = useRef(null);
  const [hasVideo, setHasVideo] = useState(true);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !stream) return;

    videoEl.srcObject = stream;

    const checkVideo = () => {
      const videoTrack = stream.getVideoTracks()[0];
      setHasVideo(Boolean(videoTrack && videoTrack.enabled && videoTrack.readyState === "live"));
    };

    checkVideo();

    const trackHandlers = stream.getVideoTracks().map((track) => {
      const handler = () => checkVideo();
      track.addEventListener("ended", handler);
      track.addEventListener("mute", handler);
      track.addEventListener("unmute", handler);
      return { track, handler };
    });

    const interval = setInterval(checkVideo, 1000);

    return () => {
      clearInterval(interval);
      trackHandlers.forEach(({ track, handler }) => {
        track.removeEventListener("ended", handler);
        track.removeEventListener("mute", handler);
        track.removeEventListener("unmute", handler);
      });
      if (videoEl) {
        videoEl.srcObject = null;
      }
    };
  }, [stream]);

  const displayName = name || "Guest";

  return (
    <div
      className={`participant-tile${isActiveSpeaker ? " participant-tile--active" : ""}`}
      data-socket={socketId}
    >
      <div className="participant-tile__media">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className={hasVideo ? "" : "participant-tile__video--hidden"}
        />
        {!hasVideo && (
          <div
            className="participant-tile__avatar"
            style={{ backgroundColor: hashColor(displayName) }}
            aria-hidden="true"
          >
            {getInitials(displayName)}
          </div>
        )}
      </div>
      <div className="participant-tile__footer">
        <span className="participant-tile__name">{displayName}</span>
        {isActiveSpeaker && <span className="participant-tile__speaking">Speaking</span>}
      </div>
    </div>
  );
}
