import { Server } from "socket.io";

let connections = {}; //tracks which user are in the room like { "room1": [socketId1, socketId2],"room2": [socketId3] }
let messages = {}; //Stores chat history per room like {"room1": [{ sender, data, socket-id-sender }]}
let timeOnline = {}; //Tracks when user joined { socketId1: Date }
let userNames = {}; // Maps socket IDs to display names

export const connectToSocket = (server) => { //initailize socket.io server
  const io = new Server(server,{
   cors:{
  origin:"*",
  methods:["GET","POST"],
  allowedHeader:["*"], 
  credentials:true
}

  });

  io.on("connection", (socket) => { //run this code when new user connection to server and "connection" built-in event in Socket.io

    console.log("Something connected");


    socket.on("join-call", (path, username) => { //"join-call" built-in event in Socket.io 
      if (connections[path] === undefined) { //Create room if not exists
        connections[path] = []; 
      }
      connections[path].push(socket.id);//Add user to room

      timeOnline[socket.id] = new Date();//Track join time
      userNames[socket.id] = username || "Guest";

      // Share existing participants with the newcomer
      for (let a = 0; a < connections[path].length; a++) {
        const existingId = connections[path][a];
        if (existingId !== socket.id && userNames[existingId]) {
          io.to(socket.id).emit("participant-info", existingId, userNames[existingId]);
        }
      }

      // Notify room about the new participant's display name
      for (let a = 0; a < connections[path].length; a++) {
        if (connections[path][a] !== socket.id) {
          io.to(connections[path][a]).emit("participant-info", socket.id, userNames[socket.id]);
        }
      }

      for (let a = 0; a < connections[path].length; a++) { //Sends to all users:Who joined (socket.id) Current users list
        io.to(connections[path][a]).emit("user-joined", socket.id,connections[path]);
      }

      if (messages[path] !== undefined) { //Send old messages to new user
        for (let a = 0; a < messages[path].length; ++a) {
          io.to(socket.id).emit(
            "chat-message",
            messages[path][a]["data"],
            messages[path][a]["sender"],
            messages[path][a]["socket-id-sender"]
          );
        }
      }
    });

    socket.on("signal", (toID, message) => { //toID → receiver’s socket ID , message → signaling data , socket.id → sender’s ID (User A)
      io.to(toID).emit("signal", socket.id, message); //Data sent: socket.id → who sent it ,message → actual signaling data
    });

    //Why “signal” is needed
    // In WebRTC:
    // Two browsers cannot directly connect at first
    // They must exchange:
        // Connection info
        // Network details

    socket.on("chat-message", (data, sender) => { // event triggered when actual msg is sent 
      const [matchingRoom, found] = Object.entries(connections).reduce( //Loops over all rooms Checks: “Does this room contain my socket.id
        ([room, isFound], [roomKey, roomValue]) => {
          if (!isFound && roomValue.includes(socket.id)) {
            return [roomKey, true];
          }
          return [room, isFound];
        },
        ["", false]
      );

      if (found) { //if no msg is sent by anyone and u are the one sending it it creates an array
        if (messages[matchingRoom] === undefined) {
          messages[matchingRoom] = [];
        }

        messages[matchingRoom].push({ //sends msg into array
          sender: sender,
          data: data,
          "socket-id-sender": socket.id,
        });

        console.log("message", matchingRoom, ":", sender, data);

        connections[matchingRoom].forEach((elem) => {//sends msg to all connected users
          io.to(elem).emit("chat-message", data, sender, socket.id);
        });
      }
    });

    socket.on("leave-call", () => {
      delete userNames[socket.id];
      socket.disconnect();
    });

    socket.on("disconnect", () => { //when user disconnects
      delete userNames[socket.id];
      let key;
      const diffTime = Math.abs(timeOnline[socket.id] - new Date()); // calculate how long user was connected

      for (const [k, v] of Object.entries(connections)) { //k = room name, v = array of socket IDs beacuse connections looks like:

// {
//   "room1": ["id1", "id2"],
//   "room2": ["id3"]
// }
        for (let a = 0; a < v.length; ++a) { //to go through entire array
          if (v[a] === socket.id) {
            key = k;

            for (let a = 0; a < connections[key].length; ++a) { //tell all user's that one person is disconnected
              io.to(connections[key][a]).emit("user-left", socket.id);
            }

            const index = connections[key].indexOf(socket.id); //Deletes the socket ID from that room’s array and Remove the user from the room
            connections[key].splice(index, 1);

            if (connections[key].length === 0) { //delete room if empty
              delete connections[key];
            }

            break;
          }
        }
      }
    });
  });

  return io;
};
