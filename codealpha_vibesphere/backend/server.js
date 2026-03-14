const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server,{
  cors:{ origin:"*" }
});

const SECRET = "supersecretkey";

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

// ================= DATABASE =================

const db = new sqlite3.Database("./database.db");

db.serialize(() => {

db.run(`
CREATE TABLE IF NOT EXISTS users(
id INTEGER PRIMARY KEY AUTOINCREMENT,
username TEXT UNIQUE,
email TEXT UNIQUE,
password TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS posts(
id INTEGER PRIMARY KEY AUTOINCREMENT,
content TEXT,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`);

/* NEW TABLE FOR CHAT */

db.run(`
CREATE TABLE IF NOT EXISTS messages(
id INTEGER PRIMARY KEY AUTOINCREMENT,
sender TEXT,
receiver TEXT,
message TEXT,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
`);

});


// ================= REGISTER =================

app.post("/api/auth/register", async (req,res)=>{

const {username,email,password} = req.body;

if(!username || !email || !password)
return res.status(400).send("All fields required");

const hashed = await bcrypt.hash(password,10);

db.run(
"INSERT INTO users (username,email,password) VALUES (?,?,?)",
[username,email,hashed],
function(err){

if(err) return res.status(400).send("User already exists");

res.send("User registered successfully");

});

});


// ================= LOGIN =================

app.post("/api/auth/login",(req,res)=>{

const {email,password} = req.body;

db.get("SELECT * FROM users WHERE email=?",[email],async(err,user)=>{

if(!user) return res.status(400).send("User not found");

const valid = await bcrypt.compare(password,user.password);

if(!valid) return res.status(400).send("Invalid password");

const token = jwt.sign({id:user.id},SECRET,{expiresIn:"1h"});

res.json({token,username:user.username});

});

});


// ================= AUTH =================

function authMiddleware(req,res,next){

const authHeader = req.headers["authorization"];

if(!authHeader) return res.status(401).send("Access denied");

const token = authHeader.split(" ")[1];

try{
jwt.verify(token,SECRET);
next();
}catch{
res.status(400).send("Invalid token");
}

}


// ================= POSTS =================

app.post("/api/posts",authMiddleware,(req,res)=>{

const {content} = req.body;

db.run(
"INSERT INTO posts(content) VALUES(?)",
[content],
function(){

res.send("Post created");

});

});

app.get("/api/posts",authMiddleware,(req,res)=>{

db.all(
"SELECT * FROM posts ORDER BY created_at DESC",
[],
(err,rows)=>{
res.json(rows);
});

});


// ================= SOCKET CHAT =================

io.on("connection",(socket)=>{

console.log("User connected:",socket.id);

/* SEND MESSAGE */

socket.on("send_message",(data)=>{

const {sender,receiver,message} = data;

/* SAVE MESSAGE */

db.run(
"INSERT INTO messages(sender,receiver,message) VALUES(?,?,?)",
[sender,receiver,message]
);

/* BROADCAST MESSAGE */

io.emit("receive_message",data);

});

socket.on("disconnect",()=>{
console.log("User disconnected");
});

});


// ================= START SERVER =================

server.listen(5000,()=>{
console.log("Server running at http://localhost:5000");
});