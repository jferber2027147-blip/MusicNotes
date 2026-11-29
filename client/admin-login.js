const message = document.getElementById("message");

document.getElementById("loginBtn").addEventListener("click", async function () {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  if (!username || !password) {
    message.textContent = "Please enter your email and password.";
    return;
  }

  try {
    const response = await fetch("/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username, password: password })
    });
    const data = await response.json();
    message.textContent = data.msg;

    if (data.success) {
      sessionStorage.setItem("adminUser", data.username);
      window.location.href = "/admin";
    }
  } catch (error) {
    message.textContent = "Could not reach the server.";
  }
});