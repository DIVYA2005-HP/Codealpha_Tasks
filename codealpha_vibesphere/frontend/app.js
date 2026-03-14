// ================= REGISTER =================
function registerUser(){

let username = document.getElementById("regUsername").value.trim();
let email = document.getElementById("regEmail").value.trim();
let password = document.getElementById("regPassword").value.trim();

let userError = document.getElementById("userError");
let emailError = document.getElementById("emailError");
let passError = document.getElementById("passError");

let success = document.getElementById("registerSuccess");

userError.innerText = "";
emailError.innerText = "";
passError.innerText = "";

let emailPattern = /^[^ ]+@[^ ]+\.[a-z]{2,3}$/;

if(username === ""){
userError.innerText = "Username required";
return;
}

if(username.length < 3){
userError.innerText = "Minimum 3 characters";
return;
}

if(email === ""){
emailError.innerText = "Email required";
return;
}

if(!email.match(emailPattern)){
emailError.innerText = "Invalid email";
return;
}

if(password === ""){
passError.innerText = "Password required";
return;
}

if(password.length < 6){
passError.innerText = "Password must be 6+ characters";
return;
}

success.classList.remove("hidden");

setTimeout(()=>{
window.location.href="login.html";
},1500);

}
async function registerUser() {

  const username = document.getElementById("regUsername").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value.trim();

  if (!username || !email || !password) {
    alert("Please fill all fields");
    return;
  }

  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password })
  });

  const message = await res.text();

  if (!res.ok) {
    alert(message);
    return;
  }

  document.getElementById("registerSuccess").classList.remove("hidden");

  setTimeout(() => {
    window.location.href = "login.html";
  }, 1200);
}


// ================= LOGIN =================
async function loginUser() {

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  if (!email || !password) {
    alert("Please fill all fields");
    return;
  }

  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  if (!res.ok) {
    alert(await res.text());
    return;
  }

  const data = await res.json();
  localStorage.setItem("token", data.token);

  document.getElementById("loginSuccess").classList.remove("hidden");

  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 1000);
}


// ================= AUTH CHECK =================
function checkAuth() {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "login.html";
  }
}


// ================= LOGOUT =================
function logout() {
  localStorage.removeItem("token");
  window.location.href = "login.html";
}


// ================= CREATE POST =================
async function createPost() {
  const content = document.getElementById("postContent").value.trim();

  if (!content) return;

  await fetch("/api/posts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + localStorage.getItem("token")
    },
    body: JSON.stringify({ content })
  });

  document.getElementById("postContent").value = "";
  loadPosts();
}


// ================= LOAD POSTS =================
async function loadPosts() {
  const res = await fetch("/api/posts", {
    headers: {
      "Authorization": "Bearer " + localStorage.getItem("token")
    }
  });

  if (!res.ok) {
    logout();
    return;
  }

  const posts = await res.json();

  document.getElementById("posts").innerHTML = posts
    .map(p => `
      <div class="post fade-in">
        ${p.content}
        <div class="like-btn" onclick="likePost(this)">❤️ Like</div>
      </div>
    `)
    .join("");
}


// ================= LIKE =================
function likePost(el) {
  el.innerHTML = "💖 Liked";
}

// SECTION SWITCHING
function showSection(sectionId) {

  document.querySelectorAll(".section").forEach(sec => {
    sec.classList.add("hidden");
  });

  document.getElementById(sectionId).classList.remove("hidden");

  if (sectionId === "home") {
    loadPosts();
  }
}

// SIDEBAR TOGGLE
function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("collapsed");
}

// Display Post
if(document.getElementById("displayPost")){
  document.getElementById("displayPost").innerText =
    localStorage.getItem("userPost");
}

// Like Function
function likePost(){
  alert("You liked this vibe 💖");
}

// Sidebar Toggle
function toggleSidebar(){
  document.getElementById("sidebar").classList.toggle("collapsed");
}

// Dropdown Toggle
function toggleMenu(){
  let menu = document.getElementById("homeMenu");

  if(menu.style.display === "block"){
    menu.style.display = "none";
  } else {
    menu.style.display = "block";
  }
}
document.querySelectorAll(".post-card").forEach(post => {

  let postId = post.getAttribute("data-post");

  let likeBtn = post.querySelector(".like-btn");
  let likeCount = post.querySelector(".like-count");
  let commentBtn = post.querySelector(".comment-btn");
  let shareBtn = post.querySelector(".share-btn");
  let commentSection = post.querySelector(".comment-section");
  let addCommentBtn = post.querySelector(".add-comment");
  let commentInput = post.querySelector(".comment-input");
  let commentsDiv = post.querySelector(".comments");
  let media = post.querySelector(".post-media");

  // Load saved likes
  let savedLikes = localStorage.getItem("likes_" + postId);
  if(savedLikes){
    likeCount.innerText = savedLikes;
  }

  // LIKE BUTTON
  likeBtn.addEventListener("click", () => {
    let count = parseInt(likeCount.innerText);
    count++;
    likeCount.innerText = count;
    localStorage.setItem("likes_" + postId, count);
  });

  // DOUBLE CLICK LIKE
  media.addEventListener("dblclick", () => {
    let count = parseInt(likeCount.innerText);
    count++;
    likeCount.innerText = count;
    localStorage.setItem("likes_" + postId, count);
  });

  // COMMENT TOGGLE
  commentBtn.addEventListener("click", () => {
    commentSection.style.display =
      commentSection.style.display === "block" ? "none" : "block";
  });

  // ADD COMMENT
  addCommentBtn.addEventListener("click", () => {
    if(commentInput.value.trim() !== ""){
      let newComment = document.createElement("p");
      newComment.innerText = commentInput.value;
      commentsDiv.appendChild(newComment);
      commentInput.value = "";
    }
  });

  // SHARE BUTTON
  shareBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Post link copied 🔥");
  });

});