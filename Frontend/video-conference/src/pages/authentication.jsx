import React from "react";
import {
  CssBaseline,
  Stack,
  Paper,
  TextField,
  Button,
  Snackbar,
} from "@mui/material";
import { AuthContext } from "../contexts/AuthContext.jsx";

export default function Authentication() {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [formState, setFormState] = React.useState(0); // 0 = Sign In, 1 = Sign Up
  const [open, setOpen] = React.useState(false);

  const { handleLogin, handleRegister } = React.useContext(AuthContext);

  const handleAuth = async () => {
    try {
      if (formState === 0) {
        // LOGIN
        await handleLogin(username, password);
      } else {
        // REGISTER (correct param order)
        let res = await handleRegister(name, username, password);
        setMessage(res);
        setOpen(true);
        setError("");
        setFormState(0);
        setPassword("");
        setUsername("");
        setName("");
      }
    } catch (err) {
      let msg = err?.response?.data?.message || "Something went wrong.";
      setError(msg);
      setOpen(true);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setError("");
    setMessage("");
  };

  return (
    <>
      <CssBaseline />
      <Stack
        alignItems="center"
        justifyContent="center"
        sx={{
          minHeight: "100vh",
          backgroundImage: `url("https://picsum.photos/1920/1080?${Date.now()}")`,
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <Paper
          elevation={6}
          sx={{
            p: 4,
            width: "100%",
            maxWidth: 400,
            borderRadius: 2,
            backgroundColor: "rgba(255, 255, 255, 0.85)",
            backdropFilter: "blur(5px)",
          }}
        >
          {/* Sign In / Sign Up Toggle */}
          <Stack direction="row" spacing={1} justifyContent="center" mb={2}>
            <Button
              variant={formState === 0 ? "contained" : "outlined"}
              onClick={() => setFormState(0)}
              fullWidth
            >
              Sign In
            </Button>
            <Button
              variant={formState === 1 ? "contained" : "outlined"}
              onClick={() => setFormState(1)}
              fullWidth
            >
              Sign Up
            </Button>
          </Stack>

          {/* Name field (Sign Up only) */}
          {formState === 1 && (
            <TextField
              margin="normal"
              required
              fullWidth
              id="fullName"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          {/* Username */}
          <TextField
            margin="normal"
            required
            fullWidth
            id="username"
            label="Username"
            value={username}
            autoFocus={formState !== 1}
            onChange={(e) => setUsername(e.target.value)}
          />

          {/* Password */}
          <TextField
            margin="normal"
            required
            fullWidth
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* Error display */}
          <p style={{ color: "red" }}>{error}</p>

          <Button
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 2, mb: 1 }}
            onClick={handleAuth}
          >
            {formState === 0 ? "Login" : "Register"}
          </Button>
        </Paper>

        {/* Snackbar for success or error messages */}
        <Snackbar
          open={open}
          autoHideDuration={4000}
          onClose={handleClose}
          message={error || message}
        />
      </Stack>
    </>
  );
}
