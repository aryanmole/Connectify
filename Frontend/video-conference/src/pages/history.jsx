import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import HomeIcon from '@mui/icons-material/Home';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';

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
        console.log("History data:", history); // Debugging line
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
    } catch (error) {
      return "Invalid date";
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "20px", display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "20px" }}>
        <IconButton onClick={() => routeTo("/home")}>
          <HomeIcon />
        </IconButton>
        <Alert severity="error">{error}</Alert>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px" }}>
      <IconButton onClick={() => routeTo("/home")}>
        <HomeIcon />
      </IconButton>

      <Typography variant="h5" gutterBottom>
        Meeting History
      </Typography>

      {meetings.length === 0 ? (
        <Typography>No meetings yet</Typography>
      ) : (
        meetings.map((e, i) => (
          <Card key={i} variant="outlined" sx={{ mb: 2 }}>
            <CardContent>
              <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
                    Code: {e.meetingcode || "N/A"}
                </Typography>
             <Typography sx={{ mb: 1.5 }} color="text.secondary">
                  Date: {e.Date ? formatDate(e.Date) : "Unknown date"}
                </Typography>
             
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}