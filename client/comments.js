// Adds a Comments button and comment section to a review card.
// Used by both profile.js and search.js.
function addCommentSection(card, reviewId) {
  const me = sessionStorage.getItem("username");

  const toggleBtn = document.createElement("button");
  toggleBtn.className = "comment-toggle";
  toggleBtn.textContent = "Comments";

  const section = document.createElement("div");
  section.className = "comment-section";
  section.style.display = "none";

  const listDiv = document.createElement("div");

  const input = document.createElement("textarea");
  input.rows = 2;
  input.maxLength = 500;
  input.placeholder = "Write a comment...";

  const postBtn = document.createElement("button");
  postBtn.className = "comment-post";
  postBtn.textContent = "Post";

  const note = document.createElement("p");
  note.className = "comment-note";

  async function loadComments() {
    try {
      const response = await fetch("/review-comments?reviewId=" + encodeURIComponent(reviewId));
      const data = await response.json();
      listDiv.textContent = "";

      if (!data.comments || data.comments.length === 0) {
        listDiv.textContent = "No comments yet. Be the first!";
        toggleBtn.textContent = "Comments";
        return;
      }

      toggleBtn.textContent = "Comments (" + data.comments.length + ")";

      data.comments.forEach(function (c) {
        const item = document.createElement("div");
        item.className = "comment";

        const who = document.createElement("a");
        who.href = "/profile?user=" + encodeURIComponent(c.username);
        who.textContent = c.username;

        const when = document.createElement("span");
        when.className = "comment-date";
        when.textContent = " " + new Date(c.createdAt).toLocaleDateString();

        const text = document.createElement("p");
        text.textContent = c.body;

        item.append(who, when, text);

        // Only the author sees a delete button on their own comment
        if (c.username === me) {
          const del = document.createElement("button");
          del.className = "comment-delete";
          del.textContent = "Delete";
          del.addEventListener("click", async function () {
            if (!confirm("Delete this comment?")) {
              return;
            }
            try {
              const res = await fetch("/delete-comment", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ commentId: c.commentId, username: me })
              });
              const result = await res.json();
              if (result.success) {
                loadComments();
              } else {
                note.textContent = result.msg;
              }
            } catch (error) {
              note.textContent = "Could not reach the server.";
            }
          });
          item.append(del);
        }

        listDiv.appendChild(item);
      });
    } catch (error) {
      listDiv.textContent = "Could not load comments.";
    }
  }

  postBtn.addEventListener("click", async function () {
    const body = input.value.trim();
    if (!body) {
      note.textContent = "Please write a comment first.";
      return;
    }

    try {
      const response = await fetch("/add-comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: reviewId, username: me, body: body })
      });
      const data = await response.json();

      if (data.success) {
        input.value = "";
        note.textContent = "";
        loadComments();
      } else {
        note.textContent = data.msg;
      }
    } catch (error) {
      note.textContent = "Could not reach the server.";
    }
  });

  toggleBtn.addEventListener("click", function () {
    if (section.style.display === "none") {
      section.style.display = "block";
      loadComments();
    } else {
      section.style.display = "none";
    }
  });

  section.append(listDiv, input, postBtn, note);
  card.append(toggleBtn, section);
}