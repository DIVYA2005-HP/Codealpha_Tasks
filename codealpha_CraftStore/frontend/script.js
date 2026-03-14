document.getElementById("completePurchaseBtn").addEventListener("click", async () => {
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        address: document.getElementById("address").value,
        total: Number(localStorage.getItem("total")) || 0
      })
    });

    const data = await response.json();

    if (response.ok) {
      alert("Order placed successfully!");
      localStorage.removeItem("cart");
      window.location.href = "success.html";
    } else {
      alert(data.message);
    }

  } catch (error) {
    console.error(error);
    alert("Network error. Please try again.");
  }
});