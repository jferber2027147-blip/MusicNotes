// Send people back to the admin login if they haven't logged in as admin
const admin = sessionStorage.getItem("adminUser");
if (!admin) {
  window.location.href = "/admin-login";
}

const list = document.getElementById("reviewList");

async function loadReviews() {
  try {
    const response = await fetch("/admin-reviews?username=" + encodeURIComponent(admin));

    // The server says this user isn't an admin
    if (response.status === 403) {
      sessionStorage.removeItem("adminUser");
      window.location.href = "/admin-login";
      return;
    }

    const data = await response.json();
    list.textContent = "";

    if (!data.reviews || data.reviews.length === 0) {
      list.textContent = "No reviews yet.";
      return;
    }

    data.reviews.forEach(function (r) {
      const card = document.createElement("div");
      card.className = "review-card";

      const heading = document.createElement("h4");
      heading.textContent = r.title + " by " + r.artist + " (" + r.itemType + ")";

      const by = document.createElement("p");
      by.className = "date";
      by.textContent = "Posted by " + r.username + " on " + new Date(r.createdAt).toLocaleDateString();

      const stars = document.createElement("p");
      stars.textContent = "Rating: " + r.rating + " / 5";

      const text = document.createElement("p");
      text.textContent = r.body;

      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = "Delete";
      deleteBtn.className = "delete-btn";
      deleteBtn.addEventListener("click", async function () {
        if (!confirm("Delete this review? This can't be undone.")) {
          return;
        }

        try {
          const res = await fetch("/admin-delete-review", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reviewId: r.reviewId, username: admin })
          });
          const result = await res.json();

          if (result.success) {
            card.remove();
          } else {
            alert(result.msg);
          }
        } catch (error) {
          alert("Could not reach the server.");
        }
      });

      card.append(heading, by, stars, text, deleteBtn);
      list.appendChild(card);
    });
  } catch (error) {
    list.textContent = "Could not load reviews.";
  }
}

document.getElementById("logoutBtn").addEventListener("click", function () {
  sessionStorage.removeItem("adminUser");
  window.location.href = "/admin-login";
});

loadReviews();