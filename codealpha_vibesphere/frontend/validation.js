function validateRegister(){

let username = document.getElementById("regUsername").value;
let email = document.getElementById("regEmail").value;
let password = document.getElementById("regPassword").value;

let emailPattern = /^[^ ]+@[^ ]+\.[a-z]{2,3}$/;

if(username == "" || email == "" || password == ""){
alert("All fields are required");
return false;
}

if(username.length < 3){
alert("Username must be at least 3 characters");
return false;
}

if(!email.match(emailPattern)){
alert("Enter valid email");
return false;
}

if(password.length < 6){
alert("Password must be at least 6 characters");
return false;
}

alert("Registration Successful!");
return true;

}