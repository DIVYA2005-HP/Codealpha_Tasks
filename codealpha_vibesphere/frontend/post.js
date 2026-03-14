function addPost() {
  let content = document.getElementById("postContent").value;

  if(content.trim() === ""){
    alert("Post cannot be empty!");
    return;
  }

  localStorage.setItem("userPost", content);

  alert("Posted Successfully!");
  window.location.href = "dashboard.html";
}