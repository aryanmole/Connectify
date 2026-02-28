import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";
import "./history.css";

export default function History() {
  const { getHistoryOfUser } = useContext(AuthContext);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const routeTo = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const history = await getHistoryOfUser();
        setMeetings(history);
      } catch (err) {
        console.error("Error fetching history:", err);
        setError("Failed to load meeting history");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [getHistoryOfUser]);

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid date";
      const day = date.getDate().toString().padStart(2, "0");
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch (e) {
      return "Invalid date";
    }
  };

  if (loading) {
    return (
      <div className="history-page">
        <div className="history-loading nb-card">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="history-page">
        <Link to="/home" className="nb-btn history-back">
          ← Home
        </Link>
        <div className="history-error nb-card">{error}</div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <Link to="/home" className="nb-btn history-back">
        ← Home
      </Link>
      <h1 className="history-title">Meeting History</h1>
      {meetings.length === 0 ? (
        <p className="history-empty">No meetings yet</p>
      ) : (
        <div className="history-list">
          {meetings.map((e, i) => (
            <div key={i} className="history-card nb-card">
              <p className="history-card-code">Code: {e.meetingcode || "N/A"}</p>
              <p className="history-card-date">
                Date: {e.Date ? formatDate(e.Date) : "Unknown date"}
              </p>
              <Link to={`/${e.meetingcode}`} className="nb-btn history-card-join">
                Join again
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
