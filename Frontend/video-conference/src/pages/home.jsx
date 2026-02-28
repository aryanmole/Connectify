import React, { useState, useContext } from "react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import withAuth from "../utils/withAuth.jsx";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";

function HomeComponent() {
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState("");
  const { addToUserHistory } = useContext(AuthContext);

  const handleJoinVideoCall = async () => {
    await addToUserHistory(meetingCode);
    navigate(`/${meetingCode}`);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/auth");
  };

  return (
    <>
      <div className="navBar">
        <h2>Connectify Video-Call</h2>
        <div className="navActions">
          <Link to="/history" className="nb-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <span aria-hidden>📋</span>
            History
          </Link>
          <button type="button" className="nb-logout nb-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="meetContainer">
        <div className="leftPanel">
          <div>
            <h2>Providing quality video call just like quality education</h2>
            <div className="nb-input-wrap">
              <input
                type="text"
                placeholder="Meeting Code"
                value={meetingCode}
                onChange={(e) => setMeetingCode(e.target.value)}
                aria-label="Meeting Code"
              />
              <button type="button" className="nb-join-btn" onClick={handleJoinVideoCall}>
                Join
              </button>
            </div>
          </div>
        </div>
        <div className="rightpanel">
          <img srcSet="/logo4.png" alt="Connectify" />
        </div>
      </div>
    </>
  );
}

export default withAuth(HomeComponent);
